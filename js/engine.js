/* Wheel of Fate — rules engine (no UI in here, so it also runs under Node for balance tests).

   How a stat is made:
     base      = race base stat (Human = 10) + flat bonus from origin
     job roll  = a random multiplier whose odds depend on the job:
                   favoured  → best of 3 dice, range ×1.5 – ×3.2
                   trained   → best of 2 dice, range ×1.15 – ×2.15
                   untouched → 1 die,          range ×0.8 – ×1.5
                   neglected → worst of 2,     range ×0.45 – ×1.05
     final     = base × job roll × job tier × talent potential × (1 + % bonuses)
   % bonuses come from talent, alignment and any Fate Threads (synergies). */
(function (root) {
  const D = root.WOF_DATA;
  const S = D.STATS;

  const WHEELS = [
    { key: 'origin', pool: 'origins', title: 'Origin', blurb: 'Where your story begins' },
    { key: 'race', pool: 'races', title: 'Race', blurb: 'The body fate gives you' },
    { key: 'talent', pool: 'talents', title: 'Talent', blurb: 'The gift you are born with' },
    { key: 'cls', pool: 'classes', title: 'Class', blurb: 'The path you will walk' },
    { key: 'alignment', pool: 'alignments', title: 'Alignment', blurb: 'The heart behind the power' },
  ];

  const AFFINITY = {
    primary: { label: 'Favoured', dice: 3, best: true, lo: 1.5, hi: 3.2 },
    secondary: { label: 'Trained', dice: 2, best: true, lo: 1.15, hi: 2.15 },
    neutral: { label: 'Untouched', dice: 1, best: true, lo: 0.8, hi: 1.5 },
    weak: { label: 'Neglected', dice: 2, best: false, lo: 0.45, hi: 1.05 },
  };
  const TIER_MULT = [1, 1.05, 1.12, 1.25, 1.45, 1.8];

  const rarityIndex = (item) => D.RARITIES.findIndex((r) => item.weight >= r.min);
  const rarityOf = (item) => D.RARITIES[rarityIndex(item)];
  const total = (pool) => pool.reduce((a, b) => a + b.weight, 0);
  const chance = (item, pool) => item.weight / total(pool);
  const find = (poolName, name) => D[poolName].find((x) => x.name === name);
  const choice = (arr, rng) => arr[Math.floor(rng() * arr.length)];

  function pick(pool, rng) {
    let r = rng() * total(pool);
    for (const item of pool) {
      r -= item.weight;
      if (r < 0) return item;
    }
    return pool[pool.length - 1];
  }

  const classTier = (cls) => TIER_MULT[rarityIndex(cls)];
  const talentPotential = (t) => (t.potential != null ? t.potential : 1 + rarityIndex(t) * 0.04);
  const affinityOf = (cls, stat) =>
    cls.primary.includes(stat) ? 'primary' : cls.secondary.includes(stat) ? 'secondary' : cls.weak.includes(stat) ? 'weak' : 'neutral';

  // ---------- element (colours the aura, the signature move and the portrait) ----------
  const TALENT_EL = [
    [/Fire|Phoenix|Dragon Heart/, 'fire'], [/Water/, 'water'], [/Earth/, 'earth'], [/Wind/, 'wind'],
    [/Lightning|Storm/, 'lightning'], [/Ice|Crystal/, 'ice'], [/Light Aff|Angel|God's|Blessed/, 'light'],
    [/Dark|Demon|Cursed|Villain|Shadow|Death/, 'dark'], [/Nature|Wood|Green|Life/, 'nature'], [/Void|Gravity/, 'void'],
    [/Time/, 'time'], [/Chaos/, 'chaos'], [/Blood/, 'blood'], [/Spirit|Soul|Dream/, 'spirit'], [/Metal/, 'metal'],
    [/Poison/, 'poison'], [/Star|Cosmic|Moon|Space/, 'star'],
  ];
  const RACE_EL = [
    [/Fire|Magma|Efreet|Phoenix|Sunforged/, 'fire'], [/Water|Mer|Sea|Leviathan|Kraken|Siren|Selkie|Kappa|Shark|Deep/, 'water'],
    [/Earth|Stone|Golem|Colossus/, 'earth'], [/Wind|Tempest|Harpy|Roc|Pegasus/, 'wind'], [/Lightning|Storm|Thunder/, 'lightning'],
    [/Ice|Frost|Yuki|Yeti/, 'ice'], [/Shadow/, 'dark'], [/Light/, 'light'], [/Nature|Dryad|Treant|Alraune|Mandrake|Myconid/, 'nature'],
    [/Vampire/, 'blood'], [/Ghost|Wraith|Banshee|Spirit/, 'spirit'], [/Metal|Iron|Clockwork|Automaton/, 'metal'], [/Time/, 'time'], [/Chaos/, 'chaos'],
  ];
  const KIT_EL = { holy: 'light', dark: 'dark', nature: 'nature', cosmic: 'star' };
  const CAT_EL = { Celestial: 'light', Fiend: 'dark', Undead: 'dark', Cosmic: 'void', Fey: 'nature' };
  function elementOf(p) {
    for (const [re, el] of TALENT_EL) if (re.test(p.talent.name)) return el;
    for (const [re, el] of RACE_EL) if (re.test(p.race.name)) return el;
    return KIT_EL[p.cls.kit] || CAT_EL[p.race.cat] || 'none';
  }

  // ---------- Fate Threads: special combinations ----------
  const HUMBLE = /^(Villager|Farmer|Beggar|Fisherman|Miner|Chef|Lumberjack|Tax Collector)$/;
  const FAMILY = [
    [/Doctor Family|Plague Town/, (c) => c.kit === 'medic'], [/Blacksmith Family|Dwarven Forge/, (c) => /Blacksmith|Artificer/.test(c.name)],
    [/Farmer Family/, (c) => /Farmer|Villager/.test(c.name)], [/Mage Family|Magic Academy|Magic Tower/, (c) => c.kit === 'arcane'],
    [/Knight Family|Royal Guard Family/, (c) => c.kit === 'guard'], [/Hunter Family/, (c) => c.kit === 'bow'],
    [/Merchant Family|Traveling Caravan/, (c) => c.kit === 'trade'], [/Priest Family|Holy Order/, (c) => c.kit === 'holy'],
    [/Scholar Family|Ancient Library/, (c) => c.kit === 'mind'], [/Pirate Crew/, (c) => c.name === 'Pirate'],
    [/Assassin Clan|Thieves' Guild/, (c) => c.kit === 'stealth' || c.kit === 'rogue'], [/Martial Sect|Hidden Monastery/, (c) => c.kit === 'martial'],
    [/Sword School/, (c) => c.kit === 'blade'], [/Circus|Wandering Bard Troupe/, (c) => c.kit === 'song'],
    [/Beast Tamer Clan|Raised by Wolves/, (c) => c.kit === 'beast'], [/Demon Cult|Necropolis/, (c) => c.kit === 'dark'],
    [/Tavern Kitchen|Innkeeper Family/, (c) => c.kit === 'kitchen'], [/Alchemist Family|Rune Workshop|Clockwork City/, (c) => c.kit === 'craft'],
    [/Gladiator Pit|Arena Champion Family/, (c) => c.kit === 'heavy'], [/Fisherman Family/, (c) => c.name === 'Fisherman'], [/Miner Family/, (c) => c.name === 'Miner'],
  ];
  const all = (n) => Object.fromEntries(S.map((k) => [k, n]));
  const THREADS = [
    { name: 'Fallen Grace', epithet: 'Fallen', desc: 'A being of heaven with a heart of darkness. Light curdles into terrible power.',
      test: (p) => p.race.cat === 'Celestial' && p.alignment.moral <= -2, bonus: () => ({ MAG: 30, STR: 15, CHA: 20, HEA: -20 }),
      look: 'fallen angel, tattered black feathered wings, shattered halo, proud tragic Lucifer-like beauty, embers falling from the sky' },
    { name: 'Redeemed Darkness', epithet: 'Redeemed', desc: 'Born of darkness, yet chose the light. The rarest kind of hero.',
      test: (p) => (p.race.cat === 'Fiend' || p.race.cat === 'Undead') && p.alignment.moral >= 2, bonus: () => ({ HEA: 40, CHA: 20, VIT: 10 }),
      look: 'monstrous features softened by gentle eyes, holy light shining through a dark body, redemption' },
    { name: 'Heaven Incarnate', epithet: 'Divine', desc: 'Holy blood, holy calling, holy heart. Miracles follow in their footsteps.',
      test: (p) => p.race.cat === 'Celestial' && p.alignment.moral >= 2 && (p.cls.kit === 'holy' || p.cls.kit === 'medic'), bonus: () => ({ HEA: 40, MAG: 20 }),
      look: 'overwhelming divine radiance, many wings of pure light' },
    { name: 'Abyss Incarnate', epithet: 'Abyssal', desc: 'Dark blood, dark arts, dark heart. Nothing holds them back.',
      test: (p) => (p.race.cat === 'Fiend' || p.race.cat === 'Undead') && p.alignment.moral <= -2 && p.cls.kit === 'dark', bonus: () => ({ MAG: 35, STR: 15 }),
      look: 'enthroned in hellfire, an army of shadows behind them' },
    { name: 'Kinslayer', epithet: 'Kinslayer', desc: 'Sworn to hunt their own kind. Nobody knows the prey better.',
      test: (p) => (p.race.cat === 'Dragon' && /Dragon Slayer/.test(p.cls.name)) || (p.race.cat === 'Fiend' && /Demon Hunter|Exorcist|Inquisitor/.test(p.cls.name)) ||
        (p.race.cat === 'Undead' && /Exorcist|Gravekeeper|Vampire Hunter/.test(p.cls.name)) || (/Vampire/.test(p.race.name) && p.cls.name === 'Vampire Hunter'),
      bonus: () => ({ STR: 25, AGI: 25, LUK: 15 }), look: 'trophies taken from their own kind hanging from the belt, haunted eyes' },
    { name: 'Born to Rule', epithet: 'Sovereign', desc: 'Raised for the throne and seated upon it. The crown fits perfectly.',
      test: (p) => /Royal Family|Noble Family|Ancient Empire|Sun Empire|Moon Kingdom|Sky Kingdom|Elven Court|Forgotten Kingdom/.test(p.origin.name) && p.cls.kit === 'rule', bonus: () => ({ CHA: 35, INT: 15 }),
      look: 'born royalty, inherited crown and ancestral regalia' },
    { name: 'Rags to Throne', epithet: 'Uncrowned', desc: 'From the very bottom to the very top. Every step was earned.',
      test: (p) => /Orphan|Slave|Slums|Refugee|Prisoner|Beggar|Royal Prison|Goblin Warren/.test(p.origin.name) && (p.cls.kit === 'rule' || rarityIndex(p.cls) >= 4), bonus: () => ({ LUK: 40, VIT: 20, CHA: 15 }),
      look: 'old scars and broken shackles beneath splendid garments' },
    { name: 'Family Trade', epithet: 'Heir', desc: 'Following the footsteps of those who raised them. The craft is in the blood.',
      test: (p) => FAMILY.some(([re, fn]) => re.test(p.origin.name) && fn(p.cls)), bonus: (p) => Object.fromEntries((p.cls.primary.length ? p.cls.primary : S).map((k) => [k, 25])), look: '' },
    { name: 'Resonance', epithet: 'Resonant', desc: 'Bloodline and gift sing the same note. Their power feeds itself.',
      test: (p) => (p.race.cat === 'Dragon' && p.talent.name === 'Dragon Heart') || (p.race.name === 'Phoenix' && p.talent.name === 'Phoenix Soul') ||
        (p.race.cat === 'Fiend' && /Demon/.test(p.talent.name)) || (p.race.cat === 'Celestial' && /Angel|God's/.test(p.talent.name)) ||
        (p.race.cat === 'Elemental' && /Affinity/.test(p.talent.name) && p.talent.name.split(' ')[0] === p.race.name.split(' ')[0]),
      bonus: () => ({ MAG: 40, STR: 15, VIT: 15 }), look: 'element and body in perfect resonance, blinding aura' },
    { name: 'Dead Hands, Living Touch', epithet: 'Gravemender', desc: 'A corpse that heals the living. Patients are nervous; results are excellent.',
      test: (p) => p.race.cat === 'Undead' && (p.cls.kit === 'medic' || /Priest|Cleric|Saint|Chef/.test(p.cls.name)), bonus: () => ({ HEA: 45, INT: 10 }),
      look: 'gentle undead healer, warm green healing light in skeletal hands' },
    { name: 'Gentle Giant', epithet: 'Gentle', desc: 'Hands that could crush mountains, used with impossible care.',
      test: (p) => (p.race.cat === 'Giantkin' || /Behemoth|Golem|Colossus|Minotaur|Bearkin/.test(p.race.name)) && ['medic', 'song', 'kitchen', 'mind'].includes(p.cls.kit), bonus: () => ({ CHA: 25, HEA: 25 }),
      look: 'enormous body, tiny delicate tools held with great care, kind smile' },
    { name: 'Overqualified', epithet: 'Humble', desc: 'A being of legend living a very small life. They seem happy about it.',
      test: (p) => rarityIndex(p.race) >= 4 && HUMBLE.test(p.cls.name), bonus: () => ({ LUK: 40, CHA: 15 }),
      look: 'immense mythical being doing humble everyday work, comedic contrast, peaceful' },
    { name: 'Underdog', epithet: 'Underdog', desc: 'Ordinary blood, no gift, an impossible calling. The world loves this story.',
      test: (p) => rarityIndex(p.race) === 0 && /Talentless|Below Average|Background Character|Unlucky/.test(p.talent.name) && rarityIndex(p.cls) >= 3, bonus: () => all(30),
      look: 'bruised, bandaged, exhausted and still standing, burning determination' },
    { name: 'Wolf in the Fold', epithet: 'False Saint', desc: 'A holy office held by a rotten heart. The congregation suspects nothing.',
      test: (p) => p.cls.kit === 'holy' && p.alignment.moral <= -2 && p.race.cat !== 'Celestial', bonus: () => ({ CHA: 30, INT: 20, HEA: -15 }),
      look: 'holy vestments, a sinister shadow with horns cast behind them, false smile' },
    { name: 'Monster with a Heart', epithet: 'Kindhearted', desc: 'A terror to look at; a saint to know.',
      test: (p) => /Ogre|Troll|Orc|Goblin|Cyclops|Flesh Amalgam|Eldritch Horror|Gazer|Mindeater|Chimera|Manticore/.test(p.race.name) && p.alignment.moral >= 2, bonus: () => ({ CHA: 30, HEA: 20 }), look: 'fearsome creature with a warm kind expression, children unafraid nearby' },
    { name: 'Destined Rivalry', epithet: 'Fated', desc: 'Hero and villain destinies collide inside one soul.',
      test: (p) => (p.talent.name === "Hero's Destiny" && p.alignment.moral <= -2) || (p.talent.name === "Villain's Destiny" && p.alignment.moral >= 2), bonus: () => all(20), look: 'face split between light and shadow' },
  ];
  const threadsOf = (p) => THREADS.filter((t) => t.test(p));

  // ---------- stats ----------
  const GRADES = [[350, 'EX'], [180, 'SSS'], [100, 'SS'], [60, 'S'], [40, 'A'], [27, 'B'], [18, 'C'], [12, 'D'], [8, 'E'], [0, 'F']];
  const gradeOf = (v) => GRADES.find(([min]) => v >= min)[1];
  const rankOf = (power) => [...D.RANKS].reverse().find((r) => power >= r.min);
  const rollWord = (u) => (u >= 0.95 ? 'Perfect' : u >= 0.8 ? 'Great' : u >= 0.5 ? 'Good' : u >= 0.2 ? 'Fair' : 'Poor');

  function rollStats(p, rng) {
    const threads = threadsOf(p);
    const tier = classTier(p.cls);
    const pot = talentPotential(p.talent);
    const stats = {}, detail = {};
    S.forEach((k) => {
      const aff = affinityOf(p.cls, k);
      const A = AFFINITY[aff];
      let u = rng();
      for (let i = 1; i < A.dice; i++) u = A.best ? Math.max(u, rng()) : Math.min(u, rng());
      const job = A.lo + (A.hi - A.lo) * u;
      const base = Math.max(1, p.race.stats[k] + (p.origin.bonus[k] || 0));
      let pct = (p.talent.bonus[k] || 0) + (p.alignment.bonus[k] || 0);
      threads.forEach((t) => (pct += t.bonus(p)[k] || 0));
      pct = Math.max(-90, pct);
      const value = Math.max(1, Math.round(base * job * tier * pot * (1 + pct / 100)));
      stats[k] = value;
      detail[k] = { race: p.race.stats[k], origin: p.origin.bonus[k] || 0, aff, u, job, pct, grade: gradeOf(value), roll: rollWord(u) };
    });
    return { stats, detail, tier, pot };
  }

  // ---------- flavour ----------
  const EPITHETS = {
    STR: ['Mountain-Breaker', 'Iron-Fisted', 'Unstoppable'], VIT: ['Undying', 'Unbroken', 'Iron Wall'], AGI: ['Windrunner', 'Unseen', 'Swift'],
    INT: ['All-Knowing', 'Mastermind', 'Sage'], MAG: ['Spellstorm', 'Worldshaper', 'Arcane'], HEA: ['Lifegiver', 'Merciful', 'Mender of Wounds'],
    CHA: ['Beloved', 'Silver-Tongued', 'Radiant'], LUK: ['Fate-Kissed', 'Fortunate', 'Gambler of Gods'],
  };
  const QUALITY = [['Rusty', 'Chipped', 'Second-hand'], ['Rusty', 'Worn', 'Plain'], ['Iron', 'Sturdy', 'Reliable'], ['Steel', 'Fine', 'Tempered'], ['Enchanted', 'Runed', 'Masterwork'],
    ['Enchanted', 'Masterwork', 'Mithril'], ['Legendary', 'Dragonforged', 'Soulbound'], ['Legendary', 'Cursed-King', 'Heavenforged'], ['Mythic', 'Godslaying', 'Starforged'], ['World-Ending', 'Primordial', 'Fate-Cutting'], ['Unnameable', 'Reality-Breaking', 'Origin']];
  const HEART = { '3': 'They have never once turned away a soul in need.', '2': 'Wherever they walk, frightened people find their courage.', '1': 'They keep their word, even when it costs them.',
    '0': 'They take no side but their own road.', '-1': 'Laws, to them, are suggestions written by weaker people.', '-2': 'They smile while they plot, and the world is their chessboard.', '-3': 'Where they pass, kingdoms become footnotes.' };
  const an = (w) => (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + w;
  const GRAND = ['humble and ordinary, worn simple clothes', 'humble and ordinary, worn simple clothes', 'a capable young adventurer', 'a seasoned veteran with quality gear', 'powerful and imposing, ornate gear',
    'a renowned champion, ornate glowing gear', 'legendary overwhelming presence, glowing with power', 'catastrophic power radiating outward, sky reacting', 'godlike being, divine scale, awe-inspiring',
    'world-ending godlike entity, cosmic scale', 'incomprehensible supreme being beyond reality, cosmic scale'];
  const STYLES = {
    painting: 'epic dark fantasy character portrait, highly detailed digital painting, dramatic rim lighting, intricate details, trading card game illustration',
    anime: 'anime key visual, fantasy character portrait, crisp cel shading, vibrant colours, highly detailed',
    realistic: 'cinematic photorealistic fantasy character portrait, dramatic lighting, shallow depth of field, film still',
    pixel: 'detailed 16-bit pixel art character portrait, fantasy RPG, rich palette',
    ink: 'ink and watercolour fantasy illustration, expressive brushwork, parchment tones, storybook art',
  };

  function buildPrompt(c, style) {
    const p = picksOf(c);
    const el = D.ELEMENTS[c.element];
    const top = c.topStat;
    const body = { STR: 'powerful muscular build', VIT: 'rugged unbreakable physique', AGI: 'lean and poised to move', INT: 'piercing intelligent eyes', MAG: 'eyes glowing with arcane power',
      HEA: 'gentle caring expression', CHA: 'captivating regal beauty', LUK: 'confident lucky grin' }[top];
    const knots = threadsOf(p);
    const threads = knots.map((t) => t.look).filter(Boolean);
    const fallen = knots.some((t) => t.name === 'Fallen Grace'); // the halo-and-white-wings look would contradict it
    const parts = [
      STYLES[style] || STYLES.painting,
      `${an(p.race.look || p.race.name)} who is ${an(p.cls.name.toLowerCase())}`,
      fallen ? '' : D.CATEGORIES[p.race.cat].look, D.KITS[p.cls.kit].look, `wielding ${an(c.weapon.toLowerCase())}`,
      p.alignment.look, ...threads, el.aura, body, GRAND[c.rankIndex],
      `background: ${p.origin.name.toLowerCase()}`, 'upper body, centered composition, no text, no watermark',
    ];
    return parts.filter(Boolean).join(', ');
  }

  const picksOf = (c) => ({ origin: find('origins', c.picks.origin), race: find('races', c.picks.race), talent: find('talents', c.picks.talent), cls: find('classes', c.picks.cls), alignment: find('alignments', c.picks.alignment) });

  function build(name, p, rng) {
    const rolled = rollStats(p, rng);
    const threads = threadsOf(p);
    const power = S.reduce((a, k) => a + rolled.stats[k], 0);
    const rank = rankOf(power);
    const rankIndex = D.RANKS.indexOf(rank);
    const sorted = [...S].sort((a, b) => rolled.stats[b] - rolled.stats[a]);
    const topStat = sorted[0], lowStat = sorted[7];
    const element = elementOf(p);
    const el = D.ELEMENTS[element];
    const kit = D.KITS[p.cls.kit];
    const weapon = `${choice(QUALITY[rankIndex], rng)} ${choice(kit.weapons, rng)}`;
    const ability = `${el.adj ? el.adj + ' ' : ''}${choice(kit.moves, rng)}`;
    const epithet = 'the ' + (threads[0] ? threads[0].epithet : choice(EPITHETS[topStat], rng));

    const raceTop = [...S].sort((a, b) => p.race.stats[b] - p.race.stats[a]);
    const fit = !p.cls.primary.length ? 'asked nothing special of them, and they asked nothing of it'
      : p.cls.primary.includes(raceTop[0]) ? `came as naturally as breathing — ${p.race.name} blood is made for it`
      : p.cls.primary.includes(raceTop[7]) ? `was an uphill climb against their very nature, and they climbed anyway` : 'was a choice, not a birthright';
    const story = [
      `${name} came into the world as ${an(p.race.name)} of the ${p.origin.name}, marked from the first breath by the talent the old ones call “${p.talent.name}”.`,
      `The path of the ${p.cls.name} ${fit}.`,
      HEART[String(p.alignment.moral)],
      threads.length ? `Fate tied a strange knot in their thread: ${threads.map((t) => t.name).join(' and ')}.` : '',
      `Their greatest gift is ${D.STAT_INFO[topStat].name.toLowerCase()}; their quiet shame, ${D.STAT_INFO[lowStat].name.toLowerCase()}.`,
    ].filter(Boolean).join(' ');

    const c = {
      id: Date.now().toString(36) + Math.floor(rng() * 1e6).toString(36), name, created: Date.now(),
      picks: { origin: p.origin.name, race: p.race.name, talent: p.talent.name, cls: p.cls.name, alignment: p.alignment.name },
      stats: rolled.stats, detail: rolled.detail, tier: rolled.tier, pot: rolled.pot, power, rank: rank.key, rankIndex, topStat, lowStat, element,
      epithet, subtitle: `${p.alignment.adj} ${p.race.name} ${p.cls.name}`, weapon, ability,
      threads: threads.map((t) => ({ name: t.name, desc: t.desc })), story, seed: Math.floor(rng() * 1e9),
    };
    return c;
  }

  function generate(name, rng) {
    const p = {};
    WHEELS.forEach((w) => (p[w.key] = pick(D[w.pool], rng)));
    return build(name, p, rng);
  }

  // ---------- arena ----------
  function battle(a, b, rng) {
    const mk = (c) => ({ c, max: 40 + c.stats.VIT * 6, hp: 40 + c.stats.VIT * 6, atk: Math.max(c.stats.STR, c.stats.MAG) + 0.3 * Math.min(c.stats.STR, c.stats.MAG), magic: c.stats.MAG > c.stats.STR });
    const A = mk(a), B = mk(b), log = [];
    const say = (t, kind) => log.push({ t, kind: kind || '', a: Math.max(0, Math.round(A.hp)), b: Math.max(0, Math.round(B.hp)), am: A.max, bm: B.max });
    let [x, y] = a.stats.AGI * (0.8 + rng() * 0.4) >= b.stats.AGI * (0.8 + rng() * 0.4) ? [A, B] : [B, A];
    say(`${x.c.name} moves first.`);
    for (let turn = 0; turn < 60 && A.hp > 0 && B.hp > 0; turn++) {
      const me = x.c.stats, you = y.c.stats;
      const actions = rng() < 0.25 * me.INT / (me.INT + you.INT) ? 2 : 1;
      if (actions === 2) say(`${x.c.name} reads the fight and finds an opening for two moves.`, 'int');
      for (let i = 0; i < actions && y.hp > 0; i++) {
        const dodge = Math.min(0.45, Math.max(0.03, 0.08 + 0.35 * (you.AGI - me.AGI) / (you.AGI + me.AGI)));
        if (rng() < dodge) { say(`${y.c.name} slips out of the way.`, 'dodge'); continue; }
        const crit = rng() < Math.min(0.5, Math.max(0.04, me.LUK / (me.LUK + 70)));
        let dmg = x.atk * (0.7 + rng() * 0.6) * (1 + 0.3 * me.CHA / (me.CHA + 200)) * 1.1;
        if (crit) dmg *= 2;
        dmg = Math.max(1, Math.round(dmg));
        y.hp -= dmg;
        say(crit ? `${x.c.name} unleashes ${x.c.ability} — ${dmg} damage!` : `${x.c.name} ${x.magic ? 'casts through' : 'strikes with'} the ${x.c.weapon} for ${dmg}.`, crit ? 'crit' : 'hit');
      }
      if (y.hp > 0 && x.hp < x.max && me.HEA >= 12 && rng() < 0.5) {
        const heal = Math.min(x.max - x.hp, Math.round(me.HEA * (1 + rng())));
        if (heal > 0) { x.hp += heal; say(`${x.c.name} mends ${heal} health.`, 'heal'); }
      }
      [x, y] = [y, x];
    }
    const winner = A.hp <= 0 ? b : B.hp <= 0 ? a : A.hp / A.max >= B.hp / B.max ? a : b;
    say(`${winner.name} ${winner.epithet} stands victorious.`, 'win');
    return { log, winner: winner.id };
  }

  root.WOF = { WHEELS, AFFINITY, STYLES, THREADS, rarityIndex, rarityOf, chance, find, pick, classTier, talentPotential, affinityOf, threadsOf, gradeOf, rankOf, rollStats, build, generate, buildPrompt, picksOf, battle };
})(typeof window !== 'undefined' ? window : globalThis);
