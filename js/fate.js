/* Wheel of Fate 2.0 — the rules added on top of engine.js (no UI, runs under Node too).
   engine.js still rolls the five wheels and the eight stats exactly as before. This file then gives the
   character everything else: gender, subclass, bloodline, affinities, abilities, role, power source,
   combat identity, level, potential, guild rank, rarity, fate rating, gear, lore, evolution and backdrop.
   It also holds the anime matcher and the battle simulation. All tables it reads live in codex.js. */
(function (root) {
  const D = root.WOF_DATA, W = root.WOF, K = root.WOF_CODEX, S = D.STATS;
  const byId = (list) => Object.fromEntries(list.map((x) => [x.id, x]));
  const AFF = byId(K.AFFINITIES), ABIL = byId(K.ABILITIES), BLOOD = byId(K.BLOODLINES), ART = byId(K.ARTIFACTS), BLESS = byId(K.BLESSINGS), CURSE = byId(K.CURSES);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const choice = (arr, rng) => arr[Math.floor(rng() * arr.length)];
  const wpick = (list, rng, w) => { const ws = list.map(w || ((x) => x.weight)); let r = rng() * ws.reduce((a, b) => a + b, 0); for (let i = 0; i < list.length; i++) { r -= ws[i]; if (r < 0) return list[i]; } return list[list.length - 1]; };
  const seeded = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const score = (v) => clamp(Math.round(100 * Math.log(Math.max(v, 4) / 4) / Math.log(75)), 1, 100); // a raw stat on the 1–100 comparison scale
  const tagOf = (affId) => (affId === 'spirit' ? 'soul' : affId);
  const STAT_TAG = { STR: 'strength', VIT: 'durability', AGI: 'speed', INT: 'intellect', MAG: 'magic', HEA: 'heal', CHA: 'charisma', LUK: 'luck' };
  const ACTIVE = ['strike', 'barrage', 'nuke', 'drain', 'control', 'summon'];
  const tierOfWeight = (w) => (w >= 30 ? 0 : w >= 12 ? 1 : w >= 6 ? 2 : w >= 3 ? 3 : w >= 1.5 ? 4 : 5);

  const GENDERS = ['male', 'female'];
  const rollGender = (rng) => (rng() < 0.5 ? 'male' : 'female'); // nothing else about the character is consulted

  function tagsOf(c) {
    const p = W.picksOf(c), t = new Set([...K.KIT[p.cls.kit].tags, ...K.CAT[p.race.cat].tags]);
    (c.affinities || []).forEach((a) => t.add(tagOf(a)));
    if (c.bloodline) BLOOD[c.bloodline].tags.forEach((x) => t.add(x));
    if (c.abilities) [...c.abilities.primary, ...c.abilities.secondary].forEach((id) => ABIL[id].tags.forEach((x) => t.add(x)));
    const sorted = [...S].sort((a, b) => c.stats[b] - c.stats[a]);
    t.add(STAT_TAG[sorted[0]]); t.add(STAT_TAG[sorted[1]]);
    return t;
  }

  // ---------- everything 2.0 adds to a freshly rolled character ----------
  function finish(c, rng, opts) {
    opts = opts || {};
    const p = W.picksOf(c), kit = K.KIT[p.cls.kit], cat = K.CAT[p.race.cat];
    c.v = 2;
    c.gender = GENDERS.includes(opts.gender) ? opts.gender : rollGender(rng);
    c.sub = (kit.subs.find((s) => s.id === opts.sub) || choice(kit.subs, rng)).id;
    c.bloodline = (BLOOD[opts.bloodline] || wpick(K.BLOODLINES, rng)).id;

    // affinities: the element the old engine found, or one pulled from class and race; sometimes a second
    const wanted = (opts.affinities || []).filter((id) => AFF[id]);
    const pull = new Set([...kit.tags, ...cat.tags, ...BLOOD[c.bloodline].tags]);
    const natural = c.element !== 'none' ? c.element : wpick(K.AFFINITIES, rng, (a) => (pull.has(tagOf(a.id)) ? 8 : 1)).id;
    c.affinities = [wanted[0] || natural];
    const second = wanted[1] || (rng() < 0.22 ? wpick(K.AFFINITIES.filter((a) => a.id !== c.affinities[0]), rng, (a) => (pull.has(tagOf(a.id)) ? 5 : 1)).id : null);
    if (second && second !== c.affinities[0]) c.affinities.push(second);
    const hy = K.HYBRIDS.find((h) => h.pair.every((x) => c.affinities.includes(x)) && c.affinities.length === 2);
    c.hybrid = hy ? hy.name : null;
    if (wanted[0] || c.element === 'none') c.element = AFF[c.affinities[0]].element;
    c.affinities.forEach((a) => pull.add(tagOf(a)));

    // abilities: weighted by rarity, pulled toward what the character already is; luck helps with the rare ones
    const chosen = (opts.abilities || []).filter((id) => ABIL[id]).slice(0, 4);
    const weight = (a) => a.weight * (1 + 2.5 * a.tags.filter((t) => pull.has(t)).length) * (a.weight < 5 ? 1 + c.stats.LUK / 60 : 1);
    if (!chosen.some((id) => ACTIVE.includes(ABIL[id].kind))) chosen.unshift(wpick(K.ABILITIES.filter((a) => ACTIVE.includes(a.kind) && !chosen.includes(a.id)), rng, weight).id);
    while (chosen.length < 4) chosen.push(wpick(K.ABILITIES.filter((a) => !chosen.includes(a.id)), rng, weight).id);
    c.abilities = { primary: chosen.slice(0, 2), secondary: chosen.slice(2, 4) };

    // gear, blessings and curses
    const luck = c.stats.LUK;
    c.blessing = rng() < clamp(0.16 + luck / 300, 0, 0.5) ? wpick(K.BLESSINGS, rng).id : null;
    c.curse = rng() < clamp(0.2 - luck / 400, 0.05, 0.3) ? wpick(K.CURSES, rng).id : null;
    c.artifact = rng() < clamp(0.05 + c.rankIndex * 0.03 + luck / 400, 0, 0.5) ? wpick(K.ARTIFACTS, rng, (a) => a.weight * (a.kits.includes(p.cls.kit) || a.kits.includes('any') ? 5 : 1)).id : null;
    const wt = Object.keys(K.KIT_ARMOR).find((k) => K.KIT_ARMOR[k].split(' ').includes(p.cls.kit)) || 'light';
    const fits = K.ARMOR.filter((a) => a.weight === wt && a.tier <= c.rankIndex + 1);
    c.armor = (fits.length ? fits.slice(-2)[Math.floor(rng() * Math.min(2, fits.length))] : K.ARMOR.find((a) => a.weight === wt)).id;
    if (opts.weapon) c.weapon = `${c.weapon.split(' ')[0]} ${opts.weapon}`;

    // bloodline, blessing, curse and artifact shift the rolled stats (old saves keep their numbers: flavourOnly)
    if (!opts.flavourOnly) {
      const mods = {};
      [BLOOD[c.bloodline], BLESS[c.blessing], CURSE[c.curse], ART[c.artifact]].filter(Boolean).forEach((s) => Object.entries(s.bonus).forEach(([k, v]) => (mods[k] = (mods[k] || 0) + v)));
      S.forEach((k) => { if (mods[k]) { c.stats[k] = Math.max(1, Math.round(c.stats[k] * (1 + Math.max(-80, mods[k]) / 100))); if (c.detail && c.detail[k]) c.detail[k].grade = W.gradeOf(c.stats[k]); } });
      c.mods = mods;
      c.power = S.reduce((a, k) => a + c.stats[k], 0);
      const rank = W.rankOf(c.power); c.rank = rank.key; c.rankIndex = D.RANKS.indexOf(rank);
      const sorted = [...S].sort((a, b) => c.stats[b] - c.stats[a]); c.topStat = sorted[0]; c.lowStat = sorted[7];
    }
    const sorted = [...S].sort((a, b) => c.stats[b] - c.stats[a]);

    // identity: what they are, what they trained as, what they have become
    const aff = AFF[c.affinities[0]];
    c.role = kit.role;
    c.role2 = K.STAT_ROLE[c.topStat] !== kit.role ? K.STAT_ROLE[c.topStat] : null;
    c.source = p.cls.kit === 'dark' && /dark|shadow/.test(c.affinities[0]) ? 'Shadow Energy' : cat.source && c.stats.MAG >= c.stats.STR ? cat.source : kit.source;
    const bracket = c.rankIndex <= 2 ? 0 : c.rankIndex <= 4 ? 1 : c.rankIndex <= 6 ? 2 : 3;
    let ident = kit.identity[bracket];
    if (bracket === 2) ident = `${aff.adj} ${ident}`;
    const offClass = p.cls.primary.length && !p.cls.primary.includes(c.topStat) && !p.cls.secondary.includes(c.topStat);
    if (offClass && bracket < 3) ident = `${K.STAT_TWIST[c.topStat]} ${ident}`;
    c.identity = ident; c.offClass = !!offClass;
    c.style = choice(K.STYLES, rng).id;

    // level and resources. Experience is rolled separately from power: a strong newcomer is still a newcomer.
    const exp = rng();
    c.level = clamp(Math.round(c.rankIndex * 8 + 3 + exp * 22), 1, 100);
    c.hp = 60 + c.stats.VIT * 8; c.mp = 20 + c.stats.MAG * 5 + c.stats.INT * 2;

    // potential is independent of current strength
    const P = clamp(Math.round(100 * (0.08 + 0.92 * Math.pow(rng(), 1.15)) * clamp(c.pot || 1, 0.8, 1.12)), 1, 100);
    const ceil = {}; S.forEach((k) => { const s = score(c.stats[k]); ceil[k] = clamp(Math.round(s + (100 - s) * (P / 100) * (0.45 + 0.55 * rng())), s, 100); });
    c.potential = { overall: P, stats: ceil, growth: ['Glacial', 'Slow', 'Steady', 'Fast', 'Explosive'][Math.min(4, Math.floor((P / 100 * 0.65 + rng() * 0.35) * 5))],
      awakening: clamp(Math.round(P * 0.6 + score(luck) * 0.25 + rng() * 15), 1, 99), latentMagic: c.stats.MAG <= 6 && rng() < 0.35 ? 'unknown' : null,
      ceiling: D.RANKS[Math.min(D.RANKS.length - 1, c.rankIndex + Math.floor(P / 24))].key };
    c.hidden = wpick(K.HIDDEN, rng).id;

    // evolution and transformation
    const stages = P < 35 ? 0 : P < 60 ? 1 : P < 85 ? 2 : 3;
    const racePath = K.RACE_PATHS[p.race.name] || cat.evo.map((s) => s.replace('{r}', p.race.name));
    const clsPath = K.CLASS_PATHS[p.cls.name] || kit.path;
    const conds = [`Reach level ${Math.min(100, c.level + 15)} and guild rank ${K.GUILD[Math.min(8, Math.max(1, c.rankIndex + 1))].key}`, 'Survive a battle against a clearly stronger foe', `Complete a trial of ${aff.name.toLowerCase()} that has killed everyone before them`];
    const doneStages = c.rankIndex >= 6 ? 2 : c.rankIndex >= 4 ? 1 : 0;
    const nextStage = stages > doneStages ? doneStages : -1;
    c.evolution = { race: racePath, cls: clsPath, reach: stages, next: nextStage >= 0 ? { race: racePath[nextStage], cls: clsPath[nextStage], condition: conds[nextStage] } : null, conditions: conds };
    const tags0 = tagsOf(c);
    const forms = K.TRANSFORMS.filter((t) => (t.kits.includes(p.cls.kit) || t.kits.includes('any')) && tags0.has(t.tag));
    c.transform = forms.length && rng() < 0.35 ? choice(forms, rng).id : null;

    // world and personality
    c.faction = wpick(K.FACTIONS, rng, (f) => (f.kits.includes(p.cls.kit) ? 6 : f.kits.includes('any') ? 3 : 1)).id;
    c.profession = choice(K.PROFESSIONS, rng).id;
    const traits = []; while (traits.length < 3) { const t = choice(K.TRAITS, rng); if (!traits.includes(t)) traits.push(t); }
    const moral = p.alignment.moral;
    const repute = moral <= -2 ? (c.rankIndex >= 4 ? 'Feared across borders; bounties are posted and quietly ignored.' : 'Distrusted in every town that knows the name.')
      : moral >= 2 ? (c.rankIndex >= 4 ? 'Children play at being them. Villains check the roads before travelling.' : 'Well liked locally; owed many small favours.')
        : c.rankIndex >= 4 ? 'Respected, hired often, and understood by nobody.' : 'Not yet known beyond the people they have helped or robbed.';
    c.persona = { traits, motive: choice(K.MOTIVES, rng), flaw: choice(K.FLAWS, rng), incident: choice(K.INCIDENTS, rng), objective: choice(K.OBJECTIVES, rng), reputation: repute };

    // classifications: guild rank, rarity, threat, titles and fate rating are five different judgements
    let g = Math.min(8, c.rankIndex); const notes = [];
    if (exp < 0.2 && g > 0) { g--; notes.push('unproven: too few completed contracts'); }
    if (c.lowStat === 'INT' && g >= 3) { g--; notes.push('poor control: the guild will not certify the collateral damage'); }
    if (moral <= -2 && g >= 2) { g--; notes.push('conduct: complaints on file'); }
    if (moral >= 2 && c.stats.CHA >= 30 && g < 8 && exp > 0.6) { g++; notes.push('commended: clients ask for them by name'); }
    c.guild = { key: K.GUILD[g].key, note: notes.join('; ') || 'ranked in line with assessed ability' };
    const rs = ['origin', 'race', 'talent', 'cls', 'alignment'].reduce((a, k) => a + W.rarityIndex(p[k]), 0) + c.threads.length * 3 + tierOfWeight(BLOOD[c.bloodline].weight)
      + Math.max(...chosen.map((id) => tierOfWeight(ABIL[id].weight))) + (c.artifact ? 2 : 0) + (c.affinities.length > 1 ? 1 : 0) + (c.offClass ? 1 : 0);
    const r8 = [...K.RARITY8].reverse().find((r) => rs >= r.min);
    c.rarity = { key: r8.key, score: rs };
    c.threat = [...K.THREATS].reverse().find((t) => c.power >= t.min).name;
    const x = { c, p, top: c.topStat, low: c.lowStat, rarity: r8.stars - 1, potential: P, tags: tagsOf(c) };
    c.earned = K.TITLES.filter((t) => t.test(x)).slice(0, 3).map((t) => t.id);
    c.fate = K.FATES.find((f) => f.test(x)).id;

    // backdrop: silhouette from who they are, sky and weather from the affinity
    const special = { Fiend: 'hell', Undead: 'grave', Celestial: 'heaven', Dragon: 'volcano', Aquatic: 'ocean', Cosmic: 'cosmos' }[p.race.cat];
    c.scene = special && rng() < 0.7 ? special : K.KIT_SCENE[p.cls.kit] || cat.scene;

    // strengths, weaknesses, lore
    const info = D.STAT_INFO;
    c.strengths = [`${info[sorted[0]].name} far beyond their peers`, `Reliable ${info[sorted[1]].name.toLowerCase()}`, aff.beats.length ? `${aff.name} overpowers ${aff.beats.map((b) => AFF[b === 'soul' ? 'spirit' : b].name).join(', ')}` : ''].filter(Boolean);
    c.weaknesses = [`Poor ${info[sorted[7]].name.toLowerCase()}`, aff.loses.length ? `${aff.name} falters against ${aff.loses.map((b) => AFF[b === 'soul' ? 'spirit' : b].name).join(', ')}` : '', cat.weak,
      c.curse ? CURSE[c.curse].name : '', c.artifact ? ART[c.artifact].cost : ''].filter(Boolean);
    const fac = K.FACTIONS.find((f) => f.id === c.faction), pro = K.PROFESSIONS.find((f) => f.id === c.profession), bl = BLOOD[c.bloodline];
    const pr = c.gender === 'male' ? ['He', 'his', 'him'] : ['She', 'her', 'her'];
    c.story = [c.story,
      bl.id !== 'common-blood' ? `${pr[0]} carries the ${bl.name}: ${bl.desc.charAt(0).toLowerCase() + bl.desc.slice(1)}` : '',
      `${traits[0]} and ${traits[1].toLowerCase()} by nature, ${pr[0].toLowerCase()} set out ${c.persona.motive}, though ${pr[0].toLowerCase()} ${c.persona.flaw}.`,
      `Before the adventuring life ${pr[0].toLowerCase()} worked as ${/^[aeiou]/i.test(pro.name) ? 'an' : 'a'} ${pro.name.toLowerCase()}; people still talk about the time ${pr[0].toLowerCase()} ${c.persona.incident}.`,
      `These days ${pr[0].toLowerCase()} answers to ${fac.name}.`].filter(Boolean).join(' ');
    return c;
  }

  // roll a character; opts.locks fixes any of the five wheels by name, the other opts fix 2.0 fields
  function generate(name, rng, opts) {
    opts = opts || {};
    const p = {};
    W.WHEELS.forEach((w) => { const locked = opts.locks && opts.locks[w.key] && W.find(w.pool, opts.locks[w.key]); p[w.key] = locked || W.pick(D[w.pool], rng); });
    return finish(W.build(name, p, rng), rng, opts);
  }
  // characters saved by version 1 gain the new fields without their stats changing
  function upgrade(c) { return c.v === 2 ? c : finish(c, seeded((c.seed || 1) ^ 0x5f3759df), { flavourOnly: true }); }

  // ---------- anime similarity ----------
  let ANIME = null;
  const anime = () => ANIME || (ANIME = root.WOF_ANIME_SCHEMA.parse(root.WOF_ANIME_RAW || []).list);
  const KIT_GROUPS = [['blade', 'polearm', 'heavy', 'guard'], ['bow', 'gun'], ['stealth', 'rogue'], ['arcane', 'cosmic', 'mind'], ['dark'], ['holy', 'medic'], ['nature', 'beast'], ['martial'], ['craft'], ['song', 'trade'], ['rule'], ['farm', 'kitchen']];
  const TIER_OF_RANK = [0, 0, 1, 1, 2, 2, 3, 4, 5, 6, 6];
  const pearson = (a, b) => { const n = a.length, ma = a.reduce((x, y) => x + y, 0) / n, mb = b.reduce((x, y) => x + y, 0) / n; let num = 0, da = 0, db = 0;
    for (let i = 0; i < n; i++) { num += (a[i] - ma) * (b[i] - mb); da += (a[i] - ma) ** 2; db += (b[i] - mb) ** 2; } return da && db ? num / Math.sqrt(da * db) : 0; };
  function match(c, count) {
    upgrade(c);
    const p = W.picksOf(c), tags = tagsOf(c), mine = S.map((k) => score(c.stats[k])), myTier = TIER_OF_RANK[c.rankIndex], tiers = root.WOF_ANIME_SCHEMA.TIERS;
    const group = KIT_GROUPS.find((g) => g.includes(p.cls.kit));
    const scored = anime().map((e) => {
      const shared = e.tags.filter((t) => tags.has(t));
      const dims = {
        species: { w: 12, v: e.cat === p.race.cat ? 1 : 0, why: `both are ${p.race.cat} beings` },
        archetype: { w: 16, v: e.kit === p.cls.kit ? 1 : group.includes(e.kit) ? 0.5 : 0, why: `a similar archetype (${e.archetype})` },
        role: { w: 10, v: e.role === c.role ? 1 : e.role === c.role2 ? 0.6 : 0, why: `the same combat role (${e.role})` },
        abilities: { w: 24, v: Math.min(1, shared.length / Math.min(5, e.tags.length)), why: `shared traits: ${shared.slice(0, 5).join(', ')}` },
        profile: { w: 18, v: Math.max(0, pearson(mine, S.map((k) => e.scores[k]))), why: 'a similarly shaped power profile' },
        personality: { w: 10, v: 1 - Math.abs(e.moral - p.alignment.moral) / 6, why: 'a similar moral compass' },
        scale: { w: 6, v: 1 - Math.abs(tiers.indexOf(e.tier) - myTier) / 6, why: 'a comparable scale of power' },
        luck: { w: 4, v: (c.topStat === 'LUK') === (e.scores.LUK >= 70) ? (c.topStat === 'LUK' ? 1 : 0.5) : 0, why: 'both ride their luck' },
      };
      const pct = Math.round(Object.values(dims).reduce((a, d) => a + d.w * d.v, 0));
      return { e, pct, dims };
    }).sort((a, b) => b.pct - a.pct);
    const out = [], seen = new Set();
    for (const m of scored) {
      if (seen.has(m.e.name + m.e.franchise)) continue; seen.add(m.e.name + m.e.franchise);
      const e = m.e, good = Object.entries(m.dims).filter(([, d]) => d.v >= 0.6).sort((a, b) => b[1].w * b[1].v - a[1].w * a[1].v);
      const diffs = [];
      if (m.dims.species.v === 0) diffs.push(`${e.name} is ${e.species}; ${c.name} is ${p.race.name}`);
      if (m.dims.archetype.v < 1) diffs.push(`${e.name} is ${/^[aeiou]/i.test(e.archetype) ? 'an' : 'a'} ${e.archetype.toLowerCase()}, not ${/^[aeiou]/i.test(p.cls.name) ? 'an' : 'a'} ${p.cls.name}`);
      const gap = tiers.indexOf(e.tier) - myTier;
      if (Math.abs(gap) >= 2) diffs.push(gap > 0 ? `${e.name} operates on a far larger scale of power (${e.tier})` : `${c.name} already outscales this stage of ${e.name}`);
      if (Math.abs(e.moral - p.alignment.moral) >= 3) diffs.push('their morals point in opposite directions');
      out.push({ entry: e, pct: m.pct, matched: good.map(([k]) => k), reasons: good.slice(0, 3).map(([, d]) => d.why), differences: diffs.slice(0, 2) });
      if (out.length >= (count || 5)) break;
    }
    return out;
  }

  // ---------- battle ----------
  const COOLDOWN = { strike: 2, barrage: 2, nuke: 4, drain: 3, control: 4, summon: 3, guard: 3, heal: 3, buff: 4, evade: 3 };
  const MP_COST = { strike: 12, barrage: 14, nuke: 26, drain: 16, control: 16, summon: 20, guard: 12, heal: 18, buff: 14, evade: 12 };
  const affEdge = (a, b) => { const A = AFF[a], t = tagOf(b); return A.beats.map(tagOf).includes(t) ? 1.25 : A.loses.map(tagOf).includes(t) ? 0.8 : 1; };
  const affEdgeAll = (aList, bList, hybrid) => {
    let mult = affEdge(aList[0], bList[0]);
    if (aList[1]) { const e2 = affEdge(aList[1], bList[0]); mult *= e2 > 1 ? 1.1 : e2 < 1 ? 0.92 : 1; }
    if (bList[1]) { const e3 = affEdge(aList[0], bList[1]); mult *= e3 > 1 ? 1.08 : e3 < 1 ? 0.94 : 1; }
    if (hybrid) mult *= 1.05;
    return clamp(mult, 0.72, 1.4);
  };
  function fighter(c) {
    upgrade(c);
    const p = W.picksOf(c), kit = K.KIT[p.cls.kit], abil = [...c.abilities.primary, ...c.abilities.secondary].map((id) => ABIL[id]);
    const arm = K.ARMOR.find((a) => a.id === c.armor) || { weight: 'light', tier: 1 };
    const armMit = arm.weight === 'heavy' ? 0.06 + arm.tier * 0.015 : arm.weight === 'medium' ? 0.03 + arm.tier * 0.01 : 0;
    const armDodge = arm.weight === 'light' ? 0.03 : 0;
    const maxMp = c.mp || (20 + c.stats.MAG * 5 + c.stats.INT * 2);
    const has = (k) => abil.some((a) => a.kind === k);
    return { c, max: 60 + c.stats.VIT * 8, hp: 60 + c.stats.VIT * 8, maxMp, mp: maxMp,
      atk: Math.max(c.stats.STR, c.stats.MAG) + 0.3 * Math.min(c.stats.STR, c.stats.MAG), magic: c.stats.MAG > c.stats.STR,
      aff: c.affinities[0], affs: c.affinities, hybrid: c.hybrid, color: AFF[c.affinities[0]].color,
      armMit, armDodge, form: c.transform ? K.TRANSFORMS.find((t) => t.id === c.transform) : null, transformed: false,
      basic: { name: c.weapon, fx: kit.fx, kind: 'basic' }, moves: abil.filter((a) => COOLDOWN[a.kind]), cd: {},
      regen: has('regen'), adapt: has('adapt') ? 0 : null, growth: has('growth') ? 0 : null, lucky: has('luck'), saved: false, shield: 0, buff: 0, evade: false, stun: false, minion: 0,
      tally: { dealt: 0, healed: 0, crits: 0, dodges: 0, blocks: 0, biggest: 0, biggestMove: '', stuns: 0 } };
  }
  function battle(a, b, rng, quiet) {
    const A = fighter(a), B = fighter(b), log = [];
    const say = (t, kind, extra) => { if (!quiet) log.push(Object.assign({ t, kind: kind || '', a: Math.max(0, Math.round(A.hp)), b: Math.max(0, Math.round(B.hp)), am: A.max, bm: B.max, as: Math.round(A.shield), bs: Math.round(B.shield) }, extra || {})); };
    let [x, y] = a.stats.AGI * (0.8 + rng() * 0.4) >= b.stats.AGI * (0.8 + rng() * 0.4) ? [A, B] : [B, A];
    const first = x.c.id;
    const side = (f) => (f === A ? 'a' : 'b');
    say(`${x.c.name} moves first.`, '', { who: side(x), result: 'start' });
    const strike = (me, you, mult, move, label) => {
      const ms = me.c.stats, ys = you.c.stats, who = side(me), base = { who, fx: move.fx, color: me.color, move: move.name };
      if (you.evade) { you.evade = false; you.tally.dodges++; const back = Math.max(1, Math.round(you.atk * 0.8 * (0.8 + rng() * 0.4))); me.hp -= back; you.tally.dealt += back;
        say(`${you.c.name} was never where ${move.name} landed, and answers for ${back}.`, 'dodge', Object.assign({}, base, { result: 'counter', dmg: back })); return 0; }
      const dodge = clamp(0.08 + you.armDodge + 0.35 * (ys.AGI - ms.AGI) / (ys.AGI + ms.AGI), 0.03, 0.48);
      if (rng() < dodge) { you.tally.dodges++; say(`${you.c.name} slips past ${move.name}.`, 'dodge', Object.assign({}, base, { result: 'dodge' })); return 0; }
      const crit = rng() < clamp(ms.LUK / (ms.LUK + 70) + (me.lucky ? 0.15 : 0), 0.04, 0.6);
      let dmg = me.atk * mult * (0.7 + rng() * 0.6) * (1 + 0.3 * ms.CHA / (ms.CHA + 200)) * 1.1 * affEdgeAll(me.affs, you.affs, me.hybrid);
      if (me.transformed) dmg *= 1.2;
      if (me.buff > 0) dmg *= 1.3;
      if (me.growth != null) dmg *= 1 + me.growth;
      if (you.armMit) dmg *= 1 - you.armMit;
      if (you.adapt != null) { dmg *= 1 - you.adapt; you.adapt = Math.min(0.4, you.adapt + 0.06); }
      if (crit) { dmg *= 2; me.tally.crits++; }
      dmg = Math.max(1, Math.round(dmg));
      let blocked = 0;
      if (you.shield > 0) { blocked = Math.min(you.shield, dmg); you.shield -= blocked; dmg -= blocked; you.tally.blocks++; }
      if (dmg >= you.hp && you.lucky && !you.saved) { you.saved = true; dmg = Math.max(0, Math.floor(you.hp) - 1); }
      you.hp -= dmg; me.tally.dealt += dmg;
      if (dmg > me.tally.biggest) { me.tally.biggest = dmg; me.tally.biggestMove = move.name; }
      const text = blocked && !dmg ? `${you.c.name}'s guard swallows ${move.name}.` : `${me.c.name} ${label || (crit ? 'lands a critical' : 'uses')} ${move.name} — ${dmg} damage${blocked ? ` (${blocked} blocked)` : ''}${crit ? '!' : '.'}`;
      say(text, blocked && !dmg ? 'dodge' : crit ? 'crit' : 'hit', Object.assign({}, base, { result: blocked && !dmg ? 'block' : crit ? 'crit' : 'hit', dmg }));
      return dmg;
    };
    for (let turn = 0; turn < 60 && A.hp > 0 && B.hp > 0; turn++) {
      const me = x.c.stats, you = y.c.stats, who = side(x);
      Object.keys(x.cd).forEach((k) => (x.cd[k] = Math.max(0, x.cd[k] - 1)));
      if (x.regen && x.hp < x.max) { const h = Math.round(x.max * 0.03); x.hp = Math.min(x.max, x.hp + h); x.tally.healed += h; }
      x.mp = Math.min(x.maxMp, x.mp + Math.max(4, Math.round(x.maxMp * 0.08)));
      if (x.form && !x.transformed && x.hp < x.max * 0.45) {
        x.transformed = true;
        x.shield += Math.round(x.max * 0.12);
        say(`${x.c.name} awakens ${x.form.name}!`, 'crit', { who, fx: 'aura', color: x.color, move: x.form.name, result: 'buff' });
      }
      if (x.growth != null) x.growth = Math.min(0.6, x.growth + 0.05);
      if (x.buff > 0) x.buff--;
      if (x.stun) { x.stun = false; say(`${x.c.name} is held fast and loses the moment.`, 'int', { who, result: 'stunned' }); [x, y] = [y, x]; continue; }
      const actions = rng() < 0.25 * me.INT / (me.INT + you.INT) ? 2 : 1;
      if (actions === 2) say(`${x.c.name} reads the fight and finds an opening for two moves.`, 'int', { who, result: 'read' });
      for (let i = 0; i < actions && y.hp > 0 && x.hp > 0; i++) {
        const ready = x.moves.filter((m) => !x.cd[m.id] && x.mp >= (MP_COST[m.kind] || 0));
        let mv = null;
        const heal = ready.find((m) => m.kind === 'heal'), guard = ready.find((m) => m.kind === 'guard');
        if (heal && x.hp < x.max * 0.45) mv = heal;
        else if (guard && x.shield <= 0 && rng() < 0.4) mv = guard;
        else { const pool = ready.filter((m) => m.kind !== 'heal' && m.kind !== 'guard'); if (pool.length && rng() < 0.7) mv = choice(pool, rng); }
        if (!mv) { strike(x, y, 1, x.basic, x.magic ? 'casts through the' : 'strikes with the'); }
        else {
          x.cd[mv.id] = COOLDOWN[mv.kind];
          x.mp = Math.max(0, x.mp - (MP_COST[mv.kind] || 0));
          const ev = { who, fx: mv.fx, color: x.color, move: mv.name };
          if (mv.kind === 'strike') strike(x, y, 1.5, mv);
          else if (mv.kind === 'nuke') strike(x, y, 2.3, mv, 'unleashes');
          else if (mv.kind === 'barrage') { const n = 2 + (rng() < 0.4 ? 1 : 0); for (let h = 0; h < n && y.hp > 0; h++) strike(x, y, 0.65, mv); }
          else if (mv.kind === 'summon') { strike(x, y, 1.2, mv, 'calls on'); x.minion = 2; }
          else if (mv.kind === 'drain') { const d = strike(x, y, 1.1, mv); if (d) { const h = Math.min(x.max - x.hp, Math.round(d * 0.5)); x.hp += h; x.tally.healed += h; } }
          else if (mv.kind === 'control') { const d = strike(x, y, 0.6, mv); if (d && rng() < 0.7) { y.stun = true; x.tally.stuns++; } }
          else if (mv.kind === 'guard') { x.shield = Math.round(x.atk * 1.3 + x.max * 0.08); say(`${x.c.name} raises ${mv.name}.`, 'int', Object.assign(ev, { result: 'shield' })); }
          else if (mv.kind === 'heal') { const h = Math.min(x.max - x.hp, Math.round(me.HEA * 2.5 + x.max * 0.08)); x.hp += h; x.tally.healed += h; say(`${x.c.name} uses ${mv.name} and recovers ${h}.`, 'heal', Object.assign(ev, { result: 'heal', dmg: h })); }
          else if (mv.kind === 'buff') { x.buff = 3; say(`${x.c.name} invokes ${mv.name}; their next blows land harder.`, 'int', Object.assign(ev, { result: 'buff' })); }
          else if (mv.kind === 'evade') { x.evade = true; say(`${x.c.name} readies ${mv.name}.`, 'int', Object.assign(ev, { result: 'buff' })); }
        }
      }
      if (x.minion > 0 && y.hp > 0 && x.hp > 0) { x.minion--; strike(x, y, 0.4, { name: 'a summoned ally', fx: 'summon' }, 'presses the attack with'); }
      [x, y] = [y, x];
    }
    const winner = A.hp <= 0 ? b : B.hp <= 0 ? a : A.hp / A.max >= B.hp / B.max ? a : b;
    const Wn = winner === a ? A : B, Ls = winner === a ? B : A;
    say(`${winner.name} ${winner.epithet} stands victorious.`, 'win', { who: side(Wn), result: 'win' });
    // why it went this way
    const why = [], edge = affEdge(Wn.aff, Ls.aff), back = affEdge(Ls.aff, Wn.aff);
    if (edge > 1) why.push(`${AFF[Wn.aff].name} beats ${AFF[Ls.aff].name}, so every one of ${winner.name}'s attacks hit a quarter harder.`);
    else if (back > 1) why.push(`${Ls.c.name} held the affinity advantage (${AFF[Ls.aff].name} over ${AFF[Wn.aff].name}) and still lost.`);
    if (Wn.tally.dealt > Ls.tally.dealt * 1.3) why.push(`${winner.name} simply dealt more: ${Wn.tally.dealt} damage against ${Ls.tally.dealt}.`);
    if (Wn.tally.healed > Wn.max * 0.3) why.push(`${winner.name} recovered ${Wn.tally.healed} health over the fight, which ${Ls.c.name} could not out-damage.`);
    if (Wn.tally.dodges >= 3) why.push(`Speed mattered: ${winner.name} avoided ${Wn.tally.dodges} attacks.`);
    if (Wn.tally.crits >= 2) why.push(`Luck mattered: ${Wn.tally.crits} critical hits.`);
    if (Wn.tally.stuns) why.push(`Control mattered: ${Ls.c.name} lost ${Wn.tally.stuns} turn${Wn.tally.stuns > 1 ? 's' : ''} to being held.`);
    if (Wn.tally.blocks >= 2) why.push(`${winner.name}'s guard absorbed ${Wn.tally.blocks} blows.`);
    if (Wn.tally.biggest) why.push(`The decisive blow was ${Wn.tally.biggestMove} for ${Wn.tally.biggest}.`);
    if (winner.power < Ls.c.power) why.push(`An upset: ${Ls.c.name} has the higher total power (${Ls.c.power} to ${winner.power}).`);
    if (first === winner.id && why.length < 4) why.push(`${winner.name} also struck first.`);
    return { log, winner: winner.id, why: why.slice(0, 4), left: Math.max(0, Math.round(100 * Wn.hp / Wn.max)) };
  }
  // chance that a beats b, from many quick simulated fights
  function odds(a, b, n) { n = n || 200; const rng = seeded(((a.seed || 1) * 31 + (b.seed || 7)) | 0); let w = 0; for (let i = 0; i < n; i++) if (battle(a, b, rng, true).winner === a.id) w++; return Math.round(100 * w / n); }
  // the matchup before a blow is struck
  function analysis(a, b) {
    upgrade(a); upgrade(b);
    const out = [], e = affEdge(a.affinities[0], b.affinities[0]), f = affEdge(b.affinities[0], a.affinities[0]);
    const n = (c) => c.name, A = AFF[a.affinities[0]].name, B = AFF[b.affinities[0]].name;
    if (e > 1) out.push({ for: 'a', t: `${A} beats ${B}` }); else if (f > 1) out.push({ for: 'b', t: `${B} beats ${A}` }); else out.push({ for: '', t: `${A} and ${B} are neutral to each other` });
    const cmp = (k, label) => { const r = a.stats[k] / b.stats[k]; if (r >= 1.3) out.push({ for: 'a', t: `${n(a)} ${label}` }); else if (r <= 1 / 1.3) out.push({ for: 'b', t: `${n(b)} ${label}` }); };
    cmp('AGI', 'is faster: strikes first and dodges more'); cmp('VIT', 'can take far more punishment'); cmp('INT', 'reads the fight better and earns extra moves'); cmp('LUK', 'lands more critical hits'); cmp('HEA', 'recovers more between blows');
    const pa = Math.max(a.stats.STR, a.stats.MAG), pb = Math.max(b.stats.STR, b.stats.MAG);
    if (pa / pb >= 1.3) out.push({ for: 'a', t: `${n(a)} hits much harder` }); else if (pb / pa >= 1.3) out.push({ for: 'b', t: `${n(b)} hits much harder` });
    const kinds = (c) => [...c.abilities.primary, ...c.abilities.secondary].map((id) => ABIL[id]);
    [['a', a, b], ['b', b, a]].forEach(([s, me, you]) => {
      if (kinds(me).some((k) => k.kind === 'control') && !kinds(you).some((k) => k.kind === 'evade')) out.push({ for: s, t: `${n(me)} can lock ${n(you)} down, and ${n(you)} has no escape tool` });
      if (kinds(me).some((k) => k.kind === 'evade') && kinds(you).some((k) => k.kind === 'nuke')) out.push({ for: s, t: `${n(me)} can sidestep ${n(you)}'s biggest attack and counter it` });
    });
    return out;
  }

  root.WOF2 = { GENDERS, rollGender, finish, generate, upgrade, tagsOf, match, anime, battle, odds, analysis, score, seeded, AFF, ABIL, BLOOD, ART, BLESS, CURSE };
  W.battle = (a, b, rng) => battle(a, b, rng);
})(typeof window !== 'undefined' ? window : globalThis);
