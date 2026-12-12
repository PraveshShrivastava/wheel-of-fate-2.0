/* Wheel of Fate — portrait painter.
   Draws an anime-style bust of a character straight onto a canvas, with no internet needed.
   Race decides the body (skin, ears, horns, wings, halo, tails, skull/helm/slime heads…),
   class decides the outfit, headgear and weapon, alignment decides the expression and mood,
   element decides the aura, origin decides the backdrop. Design space is 600 x 800. */
(function (root) {
  const D = root.WOF_DATA, W = root.WOF;
  const OUT = '#1b1426';
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16));
  const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const shade = (c, t) => (t < 0 ? mix(c, '#000000', -t) : mix(c, '#ffffff', t));
  const rgba = (c, a) => { const A = hex(c); return `rgba(${A[0]},${A[1]},${A[2]},${a})`; };
  function rngOf(seed) { let s = (seed % 2147483646) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

  const SKINS = ['#ffe2c9', '#f8d2ad', '#ecbd94', '#cf9668', '#a06c45', '#74492e'];
  const HAIRS = ['#2b2233', '#4a3426', '#8a5a2b', '#d9a441', '#f2e6c9', '#c0392b', '#e8e8f0', '#5b6ee1', '#7a4fbf', '#2f8f7a', '#ff8fb8', '#1d3557'];
  const EYES = ['#4fa8ff', '#5fe3a1', '#b97bff', '#ffb52e', '#ff6b8a', '#8a5a2b', '#3bd0c9'];
  const FIRE = ['#ff7a2e', '#ffb52e', '#ff4d3d'];

  const CAT = {
    Mortal: {}, Giantkin: { skin: '#d8ad80' }, Beastkin: {}, Beast: {},
    Dragon: { horns: 'dragon', wings: 'dragon', slit: true, scales: '#c0392b', wingCol: '#a93226' },
    Celestial: { halo: 'ring', wings: 'feather', wingCol: '#ffffff', hair: ['#fff6d6', '#ffe9a8', '#f4f4ff', '#ffd7ef'], skin: '#ffeede' },
    Fiend: { skin: '#cf6157', horns: 'curved', fangs: true, eye: '#ffd23d', wingCol: '#5a1620', hair: ['#1b1426', '#3a0f1c', '#e8e8f0', '#5a2a7a'] },
    Undead: { skin: '#bcc8b6', eye: '#ff4d4d', hair: ['#e8e8f0', '#2b2233', '#6b7a8a'] },
    Aquatic: { ears: 'fin', skin: '#9ad9de', hair: ['#2a7fa8', '#3bb5c4', '#1c5d8a', '#7fe0d0'], scales: '#3bb5c4' },
    Construct: { skin: '#b3b7c2', glow: true }, Elemental: { glow: true, hairStyle: 'flame' },
    Fey: { ears: 'elf', hair: ['#ffb7d9', '#b6f09c', '#c9a8ff', '#a8e8ff', '#ffe08a'] },
    Cosmic: { head: 'cosmic', glow: true },
  };
  // later rules override earlier ones
  const RULES = [
    [/Elf|Nymph|Gnome|Changeling/, { ears: 'elf' }], [/Dark Elf/, { skin: '#8a769c', hair: ['#f1f1f6', '#d9d9ee'] }],
    [/Orc/, { skin: '#86ad62', tusks: true }], [/Goblin|Redcap/, { skin: '#98c058', ears: 'elf', fangs: true }], [/Hobgoblin/, { skin: '#c08248' }],
    [/Dwarf|Leprechaun/, { beard: true }], [/Ogre/, { skin: '#c9aa62', tusks: true }], [/Troll/, { skin: '#79a474', tusks: true }], [/Cyclops/, { oneEye: true }],
    [/Frost Giant|Jotunn/, { skin: '#b4d5ee', hair: ['#f1f6ff', '#cfe6ff'] }], [/Fire Giant/, { skin: '#c0634a', hair: FIRE, hairStyle: 'flame' }], [/Titan/, { skin: '#e0c995', glow: true }],
    [/Catfolk|Nekomata|Sphinx|Rakshasa|Manticore|Chimera/, { ears: 'cat' }], [/Foxkin|Kitsune|Nine-Tailed/, { ears: 'fox', tails: 1 }], [/Kitsune/, { tails: 4 }], [/Nine-Tailed/, { tails: 9 }], [/Nekomata/, { tails: 2 }],
    [/Wolfkin|Werewolf|Fenrir|Cerberus|Hellhound|Beastman/, { ears: 'wolf', fangs: true }], [/Rabbitfolk/, { ears: 'rabbit' }], [/Bearkin|Yeti|Tanuki/, { ears: 'bear' }], [/Ratfolk/, { ears: 'rat' }],
    [/Centaur|Pegasus|Unicorn|Kirin|Minotaur|Behemoth|Satyr/, { ears: 'horse' }], [/Minotaur|Behemoth/, { horns: 'bull' }], [/Satyr/, { horns: 'ram' }],
    [/Lizardfolk|Naga|Lamia|Basilisk|Gorgon|Kobold|Sea Serpent|Hydra/, { scales: '#5aa85a', slit: true }],
    [/Harpy/, { wings: 'feather', wingCol: '#c9a27a', ears: 'feather' }], [/Tengu/, { wings: 'feather', wingCol: '#2b2b33', ears: 'feather', hair: ['#1b1426'] }],
    [/Griffin/, { wings: 'feather', wingCol: '#d9b36a', ears: 'cat' }], [/Roc/, { wings: 'feather', wingCol: '#8a6a4a' }], [/Thunderbird/, { wings: 'feather', wingCol: '#5c8dff', glow: true }],
    [/Pegasus/, { wings: 'feather', wingCol: '#ffffff', hair: ['#f4f4ff', '#cfe6ff'] }], [/Sphinx/, { wings: 'feather', wingCol: '#e8c87a' }], [/Manticore/, { wings: 'bat', wingCol: '#7a3b2e', fangs: true }],
    [/Phoenix/, { wings: 'feather', wingCol: '#ff7a2e', hairStyle: 'flame', hair: FIRE, eye: '#ffd23d' }], [/Unicorn/, { horns: 'uni', hair: ['#ffffff', '#ffd7ef', '#d7e8ff'] }],
    [/Kirin/, { horns: 'antler', scales: '#e8c87a', wings: null, halo: null }], [/Gorgon/, { hairStyle: 'snakes', hair: ['#4f8f4a'] }], [/Krakenkin|Mindeater/, { hairStyle: 'tentacle' }],
    [/Arachne|Flesh Amalgam|Eldritch/, { extraEyes: true }], [/Yeti/, { skin: '#c6e4f2', hair: ['#ffffff'] }],
    [/Frost Dragon/, { scales: '#8fd0ff', wingCol: '#6fb0e0', hair: ['#e8f6ff', '#a8d8ff'] }], [/Shadow Dragon/, { scales: '#5b4b7e', wingCol: '#2e2546', hair: ['#1b1426', '#5b4b7e'] }],
    [/Storm Dragon/, { scales: '#5c6cff', wingCol: '#3d49b5', hair: ['#ffe45c', '#5c6cff'] }], [/Crystal Dragon/, { scales: '#ff9ad5', wingCol: '#c77ab0', hair: ['#ffd7ef', '#c9f0ff'] }],
    [/Elder Dragon|Ancient Dragon/, { scales: '#e8c87a', wingCol: '#8a6a2a', glow: true }], [/Celestial Serpent/, { scales: '#7fe0d0', horns: 'antler', wings: null }],
    [/Kobold|Dragonborn|Wyrmling|Hydra/, { wings: null }], [/Kobold|Wyrmling/, { horns: 'small' }],
    [/Fallen Angel/, { wingCol: '#1d1b26', halo: 'broken', hair: ['#1b1426', '#d9d9ee', '#5a2a7a'], eye: '#e0263d' }], [/Seraphim/, { wings: 'six', glow: true }],
    [/Halo-Touched|Demigod|Star Guardian|Lightborn|Astral|Holy Spirit|Nephilim/, { wings: null }], [/Throne/, { halo: 'big', glow: true }], [/Demigod|Nephilim/, { halo: null }],
    [/Lightborn|Astral|Holy Spirit/, { skin: '#fff3d6', glow: true }], [/Valkyrie/, { hair: ['#f2e6c9', '#d9a441', '#e8e8f0'] }],
    [/Oni/, { horns: 'oni', skin: '#d85a50' }], [/Imp/, { horns: 'small', wings: 'bat' }], [/^Demon$|Devil|Succubus|Incubus|Demon Lord|Pit Fiend|Chaos Demon|Abyssal|Infernal/, { wings: 'bat' }],
    [/Succubus|Incubus/, { skin: '#efbdd2', hair: ['#ff8fb8', '#7a4fbf', '#1b1426'], eye: '#ff4fa3' }], [/Hornblood/, { skin: '#c07a98', fangs: false }], [/Abyssal/, { skin: '#4a4370', wingCol: '#241f3d' }],
    [/Chaos Demon/, { skin: '#9a5fcf', wingCol: '#4a1f6e' }], [/Asura/, { thirdEye: true, skin: '#cf5244' }], [/Rakshasa/, { skin: '#e6a455', stripes: true, horns: null }], [/Hellhound|Hellspawn/, { skin: '#8a4a44' }],
    [/Demon Lord/, { glow: true }],
    [/Skeleton|Lich|Bone Dragon/, { head: 'skull' }], [/Bone Dragon/, { horns: 'dragon', wings: 'dragon', wingCol: '#d9d2bd' }], [/Death Knight|Dullahan|Living Armor/, { head: 'helm' }],
    [/Zombie|Ghoul|Draugr|Revenant|Flesh Amalgam/, { skin: '#a4b896', stitches: true }], [/Mummy/, { bandages: true, skin: '#ddd0a8' }], [/Jiangshi/, { skin: '#bccbdc', talisman: true }],
    [/Vampire/, { skin: '#efe8f0', eye: '#e0263d', fangs: true, hair: ['#1b1426', '#e8e8f0', '#5a0f1c'] }], [/Vampire Lord/, { wings: 'bat', wingCol: '#3a0f1c' }],
    [/Ghost|Wraith|Banshee|Holy Spirit/, { ghost: true, skin: '#d6ebf7', hair: ['#eef8ff', '#bfe0f5'], glow: true }],
    [/Sharkfolk/, { skin: '#98a6ba', fangs: true }], [/Kappa/, { skin: '#96cf74' }], [/Deep One/, { skin: '#6a9a95', glow: true }], [/Leviathan|Sea Serpent/, { horns: 'dragon' }], [/Krakenkin/, { skin: '#b99ad6', hair: ['#7a4fbf'] }],
    [/Slime/, { head: 'slime' }], [/Golem|Stone Guardian|Rune Colossus|Gargoyle|Earth Elemental/, { skin: '#9a9aa4', cracks: true, bald: true }], [/Iron Golem|Metal/, { skin: '#b4bdca' }],
    [/Crystal Golem/, { skin: '#a8deff' }], [/Gargoyle/, { horns: 'curved', wings: 'bat', wingCol: '#6a6a74' }], [/Automaton|Clockwork|Arcane Construct/, { skin: '#d0d5de', seams: true }],
    [/Puppet/, { skin: '#dfb882', seams: true }], [/Scarecrow/, { skin: '#d8c090', stitches: true, hair: ['#e0b84a'], hairStyle: 'spiky' }], [/Homunculus/, { skin: '#f3e9f7', glow: false }], [/Mimic/, { skin: '#bd8a52', fangs: true }],
    [/Fire Elemental|Efreet/, { skin: '#ffa55a', hair: FIRE }], [/Water Elemental/, { skin: '#7fc2ff', hair: ['#3b8fe0', '#bfe6ff'] }], [/Earth Elemental/, { skin: '#aa8459', hairStyle: null }],
    [/Wind Elemental|Tempest/, { skin: '#c9f2e3', hair: ['#eafff8', '#9ff0d8'] }], [/Lightning Elemental/, { skin: '#fff08a', hair: ['#ffffff', '#ffe45c'] }], [/Ice Elemental/, { skin: '#d2f0ff', hair: ['#ffffff', '#a8e4ff'] }],
    [/Shadow Elemental/, { skin: '#574b7a', hair: ['#1b1426', '#8b5cf6'] }], [/Light Elemental/, { skin: '#fff6cc', hair: ['#ffffff', '#fff1b0'] }], [/Sand Wraith/, { skin: '#e0c796', hair: ['#c9a86a'] }],
    [/Magma Lord/, { skin: '#6a332a', cracks: true, hair: FIRE, horns: 'curved' }], [/Djinn/, { skin: '#6ab0ee', hair: ['#1d3557', '#ffffff'], hairStyle: 'pony' }], [/Efreet/, { horns: 'curved' }],
    [/Fairy|Pixie|Sprite|Archfey/, { wings: 'fairy' }], [/Dryad|Spriggan|Mandrake|Alraune|Nature Spirit|Treant/, { skin: '#b4d896', hairStyle: 'leaf', hair: ['#3f8f3a', '#6fbf4a', '#2f6f3a'], flower: true, glow: false }],
    [/Treant|Spriggan/, { skin: '#9a7650', cracks: true }], [/Myconid/, { skin: '#f3eadb', bald: true }], [/Archfey/, { horns: 'antler', glow: true }], [/Yuki-onna/, { skin: '#eaf6ff', hair: ['#ffffff', '#d7ecff'], ears: null }],
    [/Changeling/, { skin: '#e9e9f0', eye: '#ffffff' }], [/Leprechaun/, { hair: ['#e0762e'], ears: 'elf' }],
    [/Doppelganger/, { head: null, faceless: true, skin: '#dcdce6', bald: true, glow: false }], [/Moonchild/, { head: null, skin: '#f3f0fd', hair: ['#e8e8f6', '#cfd6ff'], crescent: true }],
    [/Flesh Amalgam/, { head: null, skin: '#e3a3a3', bald: true, glow: false }], [/Mindeater/, { head: null, skin: '#bfa3dc', bald: true }], [/Gazer/, { head: null, oneEye: true, skin: '#a379bd', hairStyle: 'tentacle', hair: ['#6a3f8a'] }],
    [/Sunforged/, { head: null, skin: '#f7c95a', hairStyle: 'flame', hair: ['#fff1b0', '#ffb52e'] }], [/Dream Walker|Time Weaver|Dimension Walker|Reality Bender/, { head: null, thirdEye: true, hair: ['#c9b6ff', '#9be8ff', '#e8e8f6'] }],
    [/Eldritch Horror/, { hairStyle: 'tentacle' }],
  ];
  function traitsOf(race) {
    const t = Object.assign({}, CAT[race.cat]);
    RULES.forEach(([re, tr]) => { if (re.test(race.name)) Object.assign(t, tr); });
    return t;
  }

  const OUTFIT = { blade: 'armor', polearm: 'armor', heavy: 'armor', guard: 'armor', bow: 'cloak', stealth: 'cloak', rogue: 'cloak', arcane: 'robe', dark: 'robe', holy: 'robe', nature: 'robe', medic: 'robe', mind: 'robe', cosmic: 'robe',
    martial: 'gi', beast: 'gi', farm: 'gi', gun: 'coat', craft: 'coat', song: 'coat', trade: 'coat', kitchen: 'coat', rule: 'mantle' };
  const CLOTH = { blade: '#8d99ae', polearm: '#7f8ea3', heavy: '#7a6a5a', guard: '#a7b3c9', bow: '#3f6b4a', stealth: '#2a2838', rogue: '#5a4632', arcane: '#3d3a9e', dark: '#2f1c40', holy: '#f4f0e6', nature: '#4f7a3f', medic: '#f2f5f7',
    mind: '#6e2f3f', cosmic: '#161d55', martial: '#c9622e', beast: '#8a6a42', farm: '#9a8a5a', gun: '#4a3a2e', craft: '#7a5a3a', song: '#c2357f', trade: '#2f5f6e', kitchen: '#f5f5f5', rule: '#8a1f2f' };
  const WEAPON = { blade: 'sword', polearm: 'spear', heavy: 'axe', guard: 'shield', bow: 'bow', arcane: 'staff', dark: 'staff', holy: 'staff', nature: 'staff', cosmic: 'staff', gun: 'gun', stealth: 'sword' };
  function headgearOf(cls, race) {
    const n = cls.name;
    if (/Myconid/.test(race.name)) return 'mushroom';
    if (/Leprechaun/.test(race.name)) return 'lephat';
    if (/Redcap/.test(race.name)) return 'redcap';
    if (/King|Emperor|Monarch|Lord$|Creator|Absolute|Saint$/.test(n)) return 'crown';
    if (/Pirate|Captain|Sailor/.test(n)) return 'tricorn';
    if (/Mage|Witch$|Sorcerer|Warlock|mancer|Elementalist|Illusionist|Enchanter|Astrologer/.test(n)) return 'wizard';
    if (/Chef/.test(n)) return 'chef';
    if (/Farmer|Fisherman|Villager/.test(n)) return 'straw';
    if (/Gunslinger|Bounty Hunter|Demon Hunter|Vampire Hunter/.test(n)) return 'cowboy';
    if (/Jester/.test(n)) return 'jester';
    if (/Druid|Shaman|Herbalist|Spirit Walker|Dancer|Idol/.test(n)) return 'flower';
    if (cls.kit === 'martial' || /Samurai|Ninja|Berserker|Brawler/.test(n)) return 'headband';
    if (cls.kit === 'craft') return 'goggles';
    if (cls.kit === 'holy' || cls.kit === 'cosmic' || cls.kit === 'rule') return 'circlet';
    return '';
  }
  const SCENES = [[/Forest|Tree|Swamp|Wolves|Hunter|Sacred|Witch|Elven/, 'trees'], [/Mountain|Glacier|Snow|Volcanic|Dragon|Dwarven|Miner|Cave|Border/, 'mountains'],
    [/Royal|Noble|Kingdom|Empire|Knight|Tower|Academy|Fortress|Guard|Prison|Mansion|Library|Clockwork|Order/, 'castle'], [/Sea|Island|Pirate|Fisher|Underwater|Lighthouse/, 'waves'],
    [/Demon|Abyss|Cult|Battlefield|Necropolis|Cursed|Haunted|Plague|Ruin|Forbidden|Experiment/, 'ruins'],
    [/Realm|Void|Rift|Gate|Star|Cosmic|Dream|Fate|Unknown|Reincarnated|Summoned|Moon|Sun|Sky|Floating/, 'cosmos']];

  function paint(cv, c, w, opt) {
    const h = Math.round(w * 4 / 3); cv.width = w; cv.height = h;
    const x = cv.getContext('2d'); x.scale(w / 600, w / 600); x.lineJoin = 'round'; x.lineCap = 'round';
    const p = W.picksOf(c), r = rngOf(c.seed || 1), pickOne = (a) => a[Math.floor(r() * a.length)];
    const T = traitsOf(p.race), el = D.ELEMENTS[c.element], moral = p.alignment.moral, kit = p.cls.kit, evil = moral <= -2, good = moral >= 2;
    const coin = r() < 0.5, fem = c.gender ? c.gender === 'female' : coin, bare = !!(opt && opt.bare); // 2.0 characters carry a gender; bare = no backdrop (visuals.js paints the scene)
    const skin = T.skin || pickOne(SKINS);
    let hair = T.hair ? pickOne(T.hair) : (c.element !== 'none' && r() < 0.35 ? el.color : pickOne(HAIRS));
    const eyeCol = T.eye || (c.element !== 'none' && r() < 0.6 ? el.color : pickOne(EYES));
    let style = T.hairStyle || pickOne(fem ? ['long', 'long', 'bob', 'pony', 'spiky'] : ['spiky', 'spiky', 'swept', 'long', 'pony']);
    if (T.bald) style = 'bald';
    const gear = headgearOf(p.cls, p.race), tall = /wizard|chef|lephat|jester|mushroom/.test(gear);
    const head = T.head || 'normal';
    const cloth0 = CLOTH[kit], cloth = evil ? shade(cloth0, -0.45) : good ? shade(cloth0, 0.08) : cloth0, trim = evil ? '#d7263d' : '#e8c87a';
    const glowEyes = !!T.glow;
    const fs = (fill, lw) => { x.fillStyle = fill; x.fill(); if (lw !== 0) { x.lineWidth = lw || 4; x.strokeStyle = OUT; x.stroke(); } };
    const ell = (cx, cy, rx, ry, rot) => { x.beginPath(); x.ellipse(cx, cy, rx, ry, rot || 0, 0, 6.2832); };
    const poly = (pts) => { x.beginPath(); pts.forEach((q, i) => x[i ? 'lineTo' : 'moveTo'](q[0], q[1])); x.closePath(); };
    const both = (fn) => { fn(1); x.save(); x.translate(600, 0); x.scale(-1, 1); fn(-1); x.restore(); }; // draw once, mirror once

    // ---------- backdrop ----------
    const skyTop = evil ? '#26060f' : good ? '#243f74' : '#17163a';
    const skyMid = mix(el.color, evil ? '#8a1230' : good ? '#f0b65a' : '#3a4a8a', 0.5);
    let g; if (!bare) { g = x.createLinearGradient(0, 0, 0, 800); g.addColorStop(0, skyTop); g.addColorStop(0.62, skyMid); g.addColorStop(1, shade(skyTop, -0.4));
    x.fillStyle = g; x.fillRect(0, 0, 600, 800);
    for (let i = 0; i < 70; i++) { x.globalAlpha = r() * 0.8; x.fillStyle = '#fff'; ell(r() * 600, r() * 520, r() * 1.8 + 0.3, r() * 1.8 + 0.3); x.fill(); }
    x.globalAlpha = 1;
    if (c.rankIndex >= 4) { x.save(); x.translate(300, 310); x.fillStyle = rgba(shade(el.color, 0.5), 0.05 + c.rankIndex * 0.008);
      for (let i = 0; i < 18; i++) { x.rotate(6.2832 / 18); poly([[0, 0], [-34, -700], [34, -700]]); x.fill(); } x.restore(); }
    g = x.createRadialGradient(300, 310, 40, 300, 310, 300); g.addColorStop(0, rgba(shade(el.color, 0.35), 0.95)); g.addColorStop(0.55, rgba(el.color, 0.45)); g.addColorStop(1, rgba(el.color, 0));
    x.fillStyle = g; x.fillRect(0, 0, 600, 800);
    ell(300, 300, 205, 205); x.strokeStyle = rgba(shade(el.color, 0.6), 0.5); x.lineWidth = 3; x.stroke();
    ell(300, 300, 222, 222); x.setLineDash([3, 14]); x.stroke(); x.setLineDash([]);
    const scene = (SCENES.find(([re]) => re.test(p.origin.name)) || [0, 'village'])[1], sil = rgba(shade(skyTop, -0.55), 0.9);
    x.fillStyle = sil;
    both(() => {
      if (scene === 'trees') for (let i = 0; i < 5; i++) { const bx = -20 + i * 46, top = 400 + ((i * 53) % 90); poly([[bx, 800], [bx + 40, top], [bx + 80, 800]]); x.fill(); poly([[bx + 8, 640], [bx + 40, top + 60], [bx + 72, 640]]); x.fill(); }
      else if (scene === 'mountains') { poly([[-40, 800], [70, 380], [150, 560], [210, 470], [300, 800]]); x.fill(); x.fillStyle = 'rgba(255,255,255,.18)'; poly([[70, 380], [48, 465], [72, 445], [96, 480]]); x.fill(); x.fillStyle = sil; }
      else if (scene === 'castle') { x.fillRect(20, 430, 56, 400); poly([[10, 430], [48, 350], [86, 430]]); x.fill(); x.fillRect(100, 500, 44, 300); poly([[92, 500], [122, 440], [152, 500]]); x.fill(); x.fillRect(0, 600, 220, 200);
        x.fillStyle = rgba('#ffd76a', 0.7); x.fillRect(42, 470, 10, 18); x.fillRect(116, 540, 9, 16); x.fillStyle = sil; }
      else if (scene === 'waves') for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(-20, 800); for (let k = 0; k <= 6; k++) x.quadraticCurveTo(-20 + k * 50 + 25, 610 + i * 45 - 26, -20 + (k + 1) * 50, 610 + i * 45); x.lineTo(300, 800); x.fill(); }
      else if (scene === 'ruins') { x.fillRect(30, 470, 36, 330); poly([[26, 470], [48, 440], [70, 470]]); x.fill(); x.fillRect(120, 560, 30, 240); poly([[112, 560], [128, 520], [158, 570]]); x.fill(); x.fillRect(0, 690, 230, 110); }
      else if (scene === 'cosmos') { ell(70, 150, 44, 44); x.fillStyle = rgba(shade(el.color, 0.3), 0.5); x.fill(); ell(70, 150, 74, 16, -0.4); x.strokeStyle = rgba('#ffffff', 0.5); x.lineWidth = 3; x.stroke(); x.fillStyle = sil; }
      else { x.fillRect(20, 600, 90, 200); poly([[8, 600], [65, 540], [122, 600]]); x.fill(); x.fillRect(140, 640, 70, 160); poly([[130, 640], [175, 596], [220, 640]]); x.fill(); x.fillStyle = rgba('#ffd76a', 0.7); x.fillRect(50, 640, 16, 20); x.fillStyle = sil; }
    });

    }
    // ---------- aura particles ----------
    const PART = { fire: 'flame', water: 'bubble', ice: 'spark', lightning: 'bolt', nature: 'leaf', earth: 'shard', metal: 'shard', dark: 'wisp', blood: 'wisp', poison: 'wisp', wind: 'leaf' }[c.element] || 'spark';
    function motes(n, front) {
      for (let i = 0; i < n; i++) {
        const px = r() * 600, py = front ? 420 + r() * 380 : r() * 620, s = (front ? 9 : 6) + r() * (front ? 16 : 10), col = r() < 0.5 ? el.color : shade(el.color, 0.5);
        x.save(); x.translate(px, py); x.rotate((r() - 0.5) * 1.4); x.globalAlpha = 0.35 + r() * 0.55; x.fillStyle = col; x.strokeStyle = col; x.shadowColor = el.color; x.shadowBlur = 14;
        if (PART === 'flame') { x.beginPath(); x.moveTo(0, -s * 1.6); x.quadraticCurveTo(s, -s * 0.2, 0, s); x.quadraticCurveTo(-s, -s * 0.2, 0, -s * 1.6); x.fill(); }
        else if (PART === 'bubble') { ell(0, 0, s * 0.7, s * 0.7); x.lineWidth = 2.5; x.stroke(); ell(-s * 0.2, -s * 0.2, s * 0.15, s * 0.15); x.fill(); }
        else if (PART === 'bolt') { x.lineWidth = 3; x.beginPath(); x.moveTo(0, -s * 2); x.lineTo(s * 0.6, -s * 0.5); x.lineTo(-s * 0.3, 0); x.lineTo(s * 0.5, s * 2); x.stroke(); }
        else if (PART === 'leaf') { ell(0, 0, s * 0.45, s, 0.5); x.fill(); }
        else if (PART === 'shard') { poly([[0, -s], [s * 0.6, 0], [0, s], [-s * 0.6, 0]]); x.fill(); }
        else if (PART === 'wisp') { x.shadowBlur = 26; ell(0, 0, s, s * 0.7); x.globalAlpha *= 0.5; x.fill(); }
        else { x.beginPath(); x.moveTo(0, -s); x.quadraticCurveTo(0, 0, s, 0); x.quadraticCurveTo(0, 0, 0, s); x.quadraticCurveTo(0, 0, -s, 0); x.quadraticCurveTo(0, 0, 0, -s); x.fill(); }
        x.restore();
      }
    }
    motes(10 + c.rankIndex * 2, false);
    if (T.ghost) x.globalAlpha = 0.86;

    // ---------- behind the body: halo ring, tails, wings, weapon ----------
    if (T.halo === 'big' || (T.halo && tall)) { x.save(); x.shadowColor = '#ffe9a8'; x.shadowBlur = 30; ell(300, 290, 190, 190); x.strokeStyle = evil ? '#7a6a3a' : '#ffe08a'; x.lineWidth = 12; x.stroke(); x.restore(); }
    for (let i = 0; i < (T.tails || 0); i++) {
      const a = T.tails === 1 ? 0.95 : -1.2 + (2.4 * i) / (T.tails - 1);
      x.save(); x.translate(300, 760); x.rotate(a); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-85, -130, -70, -330, 0, -380); x.bezierCurveTo(70, -330, 85, -130, 0, 0); fs(hair);
      x.save(); x.clip(); x.fillStyle = '#ffffff'; x.fillRect(-100, -400, 200, 110); x.restore(); x.restore();
    }
    function wing(kind, col, sc, rot) {
      both(() => {
        x.save(); x.translate(330, 560); x.rotate(rot); x.scale(sc, sc);
        const gr = x.createLinearGradient(0, 0, 260, -340); gr.addColorStop(0, shade(col, -0.25)); gr.addColorStop(1, shade(col, 0.15));
        if (kind === 'feather') {
          x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(50, -170, 140, -310, 268, -356);
          [[262, -262], [246, -182], [218, -112], [178, -52], [126, -4], [62, 30]].forEach((q) => x.quadraticCurveTo(q[0] + 42, q[1] - 26, q[0], q[1]));
          x.closePath(); fs(gr);
          x.strokeStyle = rgba(shade(col, -0.5), 0.55); x.lineWidth = 3;
          [[250, -270], [232, -190], [204, -120], [166, -62], [116, -14]].forEach((q) => { x.beginPath(); x.moveTo(40, -70); x.quadraticCurveTo(q[0] * 0.6, q[1] * 0.9, q[0], q[1]); x.stroke(); });
        } else if (kind === 'fairy') {
          x.globalAlpha *= 0.55; ell(150, -210, 160, 70, -0.7); fs(shade(el.color, 0.6), 3); ell(120, -60, 105, 48, 0.25); fs(shade(el.color, 0.75), 3); x.globalAlpha /= 0.55;
          x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 2; x.beginPath(); x.moveTo(10, -30); x.quadraticCurveTo(120, -160, 270, -300); x.moveTo(10, -20); x.lineTo(210, -70); x.stroke();
        } else {
          const tips = [[280, -340], [262, -196], [206, -104], [140, -36], [66, 16]];
          x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(70, -230, 280, -340);
          for (let i = 1; i < tips.length; i++) x.quadraticCurveTo((tips[i - 1][0] + tips[i][0]) / 2 - 44, (tips[i - 1][1] + tips[i][1]) / 2 - 34, tips[i][0], tips[i][1]);
          x.closePath(); fs(gr);
          x.strokeStyle = OUT; x.lineWidth = 5; tips.slice(1).forEach((q) => { x.beginPath(); x.moveTo(96, -196); x.quadraticCurveTo(q[0] * 0.7, q[1] * 0.9 - 20, q[0], q[1]); x.stroke(); });
          poly([[272, -338], [292, -384], [286, -330]]); fs('#f1ead8', 3);
        }
        x.restore();
      });
    }
    const wingCol = T.wingCol || '#ffffff';
    if (T.wings === 'six') { wing('feather', wingCol, 0.8, 0.75); wing('feather', wingCol, 0.95, 0.3); wing('feather', wingCol, 1.05, -0.12); }
    else if (T.wings) wing(T.wings === 'dragon' ? 'bat' : T.wings, wingCol, T.wings === 'fairy' ? 0.95 : 1.02, T.wings === 'fairy' ? 0.1 : 0);

    const weapon = WEAPON[kit], steel = evil ? '#3d3f4d' : '#cfd6e4';
    if (weapon && weapon !== 'shield' && weapon !== 'bow') {
      x.save(); x.translate(462, 640); x.rotate(0.42);
      if (weapon === 'sword') {
        poly([[-15, -100], [-15, -440], [0, -480], [15, -440], [15, -100]]); const gr = x.createLinearGradient(-15, 0, 15, 0); gr.addColorStop(0, shade(steel, 0.35)); gr.addColorStop(0.5, steel); gr.addColorStop(1, shade(steel, -0.3)); fs(gr);
        if (evil || c.rankIndex >= 5) { x.strokeStyle = evil ? '#ff3b55' : el.color; x.shadowColor = x.strokeStyle; x.shadowBlur = 16; x.lineWidth = 3; x.beginPath(); x.moveTo(0, -110); x.lineTo(0, -450); x.stroke(); x.shadowBlur = 0; }
        x.beginPath(); x.roundRect(-52, -108, 104, 18, 8); fs(trim); x.beginPath(); x.roundRect(-9, -92, 18, 74, 6); fs('#4a3426'); ell(0, -12, 13, 13); fs(trim);
      } else {
        x.beginPath(); x.roundRect(-8, -470, 16, 600, 6); fs(weapon === 'gun' ? '#3a3d4a' : '#6b4a2b');
        if (weapon === 'spear') { poly([[0, -560], [24, -480], [0, -450], [-24, -480]]); fs(steel); poly([[-8, -445], [-34, -400], [-8, -410]]); fs('#d7263d', 3); }
        else if (weapon === 'axe') { x.beginPath(); x.moveTo(8, -470); x.quadraticCurveTo(120, -500, 108, -380); x.quadraticCurveTo(70, -410, 8, -390); x.closePath(); fs(steel);
          x.beginPath(); x.moveTo(-8, -470); x.quadraticCurveTo(-120, -500, -108, -380); x.quadraticCurveTo(-70, -410, -8, -390); x.closePath(); fs(steel); }
        else if (weapon === 'gun') { x.beginPath(); x.roundRect(-14, -300, 28, 150, 6); fs('#6b4a2b'); x.beginPath(); x.roundRect(-11, -486, 22, 20, 4); fs('#23232b'); }
        else { // staff
          x.strokeStyle = trim; x.lineWidth = 9; x.beginPath(); x.arc(0, -500, 44, 0.5, 2.64); x.stroke(); x.strokeStyle = OUT; x.lineWidth = 2; x.beginPath(); x.arc(0, -500, 49, 0.5, 2.64); x.stroke();
          x.save(); x.shadowColor = el.color; x.shadowBlur = 42; ell(0, -506, 30, 30); const gr = x.createRadialGradient(-8, -516, 2, 0, -506, 30); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.4, shade(el.color, 0.3)); gr.addColorStop(1, shade(el.color, -0.4)); fs(gr, 3); x.restore();
        }
      }
      x.restore();
    }
    if (weapon === 'bow') { x.strokeStyle = OUT; x.lineWidth = 18; x.beginPath(); x.moveTo(118, 210); x.quadraticCurveTo(-10, 470, 118, 760); x.stroke(); x.strokeStyle = '#8a5a2b'; x.lineWidth = 11; x.stroke();
      x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 2; x.beginPath(); x.moveTo(118, 210); x.lineTo(118, 760); x.stroke();
      [[452, 470, -0.2], [482, 484, 0.05], [508, 506, 0.3]].forEach((q) => { x.save(); x.translate(q[0], q[1]); x.rotate(q[2]); x.fillStyle = '#6b4a2b'; x.fillRect(-3, 0, 6, 120); poly([[0, -34], [14, 6], [0, -2], [-14, 6]]); fs(trim, 3); x.restore(); }); }

    // ---------- slime: its own body ----------
    if (head === 'slime') {
      const sc = shade(c.element === 'none' ? '#58c8f0' : el.color, 0.1);
      x.beginPath(); x.moveTo(96, 716); x.bezierCurveTo(70, 470, 190, 286, 300, 286); x.bezierCurveTo(410, 286, 530, 470, 504, 716); x.quadraticCurveTo(300, 800, 96, 716); x.closePath();
      g = x.createRadialGradient(240, 420, 20, 300, 560, 300); g.addColorStop(0, rgba(shade(sc, 0.6), 0.95)); g.addColorStop(0.6, rgba(sc, 0.9)); g.addColorStop(1, rgba(shade(sc, -0.45), 0.95)); fs(g, 6);
      ell(300, 610, 70, 54); x.fillStyle = rgba(shade(sc, -0.5), 0.35); x.fill(); ell(218, 400, 46, 22, -0.6); x.fillStyle = 'rgba(255,255,255,.75)'; x.fill(); ell(258, 356, 12, 8, -0.6); x.fill();
      [[236, 520], [364, 520]].forEach((q) => { ell(q[0], q[1], 22, evil ? 16 : 30); fs('#1b1426', 0); ell(q[0] - 7, q[1] - 10, 8, 9); x.fillStyle = '#fff'; x.fill(); });
      if (evil) { x.strokeStyle = OUT; x.lineWidth = 7; x.beginPath(); x.moveTo(206, 486); x.lineTo(262, 506); x.moveTo(394, 486); x.lineTo(338, 506); x.stroke(); }
      x.strokeStyle = OUT; x.lineWidth = 5; x.beginPath(); if (good) x.arc(300, 556, 30, 0.25, 2.9); else { x.moveTo(280, 572); x.quadraticCurveTo(300, evil ? 560 : 584, 320, 572); } x.stroke();
      ell(196, 560, 22, 11); x.fillStyle = 'rgba(255,120,160,.35)'; x.fill(); ell(404, 560, 22, 11); x.fill();
    }

    // ---------- hair behind the head ----------
    const hairDark = shade(hair, -0.35), hairGrad = () => { const gr = x.createLinearGradient(0, 170, 0, 640); gr.addColorStop(0, shade(hair, 0.12)); gr.addColorStop(1, hairDark); return gr; };
    const humanoid = head !== 'slime', hairy = humanoid && head !== 'skull' && head !== 'helm' && style !== 'bald';
    if (head === 'cosmic') hair = shade(el.color, 0.3);
    function strands(kind) {
      const n = 9;
      for (let i = 0; i < n; i++) {
        const a = -2.75 + (i / (n - 1)) * 2.36, sx = 300 + Math.cos(a) * 110, sy = 300 + Math.sin(a) * 105, len = 150 + r() * 70, wob = (r() - 0.5) * 120;
        const ex = 300 + Math.cos(a) * (110 + len), ey = 300 + Math.sin(a) * (105 + len) + 60, cx = (sx + ex) / 2 + wob, cy = (sy + ey) / 2 - 40;
        x.strokeStyle = OUT; x.lineWidth = 34; x.beginPath(); x.moveTo(sx, sy); x.quadraticCurveTo(cx, cy, ex, ey); x.stroke(); x.strokeStyle = hair; x.lineWidth = 26; x.stroke();
        if (kind === 'snakes') { ell(ex, ey, 19, 15); fs(shade(hair, 0.15)); ell(ex - 6, ey - 3, 3, 3); fs('#ffd23d', 0); ell(ex + 6, ey - 3, 3, 3); x.fill(); }
        else { x.strokeStyle = rgba(shade(hair, 0.5), 0.7); x.lineWidth = 5; x.setLineDash([2, 18]); x.beginPath(); x.moveTo(sx, sy); x.quadraticCurveTo(cx, cy, ex, ey); x.stroke(); x.setLineDash([]); }
      }
    }
    if (hairy) {
      if (style === 'snakes' || style === 'tentacle') strands(style);
      else if (style === 'flame') { x.save(); x.shadowColor = hair; x.shadowBlur = 30; x.beginPath(); x.moveTo(150, 360);
        [[120, 250], [165, 240], [130, 130], [205, 175], [215, 50], [275, 140], [315, 20], [345, 140], [410, 60], [405, 180], [480, 130], [440, 250], [485, 260], [450, 360]].forEach((q) => x.lineTo(q[0], q[1]));
        x.closePath(); const gr = x.createLinearGradient(0, 30, 0, 360); gr.addColorStop(0, shade(hair, 0.55)); gr.addColorStop(1, hair); fs(gr); x.restore(); }
      else {
        const long = style === 'long', bob = style === 'bob', bot = long ? 690 : bob ? 470 : 400;
        x.beginPath(); if (long) { x.moveTo(150, 320); x.bezierCurveTo(130, 130, 470, 130, 450, 320); } else { x.moveTo(160, 320); x.bezierCurveTo(146, 148, 454, 148, 440, 320); }
        if (long) { x.bezierCurveTo(470, 470, 500, 600, 470, bot); x.lineTo(430, 650); x.lineTo(400, bot + 20); x.lineTo(200, bot + 20); x.lineTo(170, 650); x.lineTo(130, bot); x.bezierCurveTo(100, 600, 130, 470, 150, 320); }
        else { x.bezierCurveTo(450, 390, 446, bot, 414, bot + 6); x.lineTo(186, bot + 6); x.bezierCurveTo(154, bot, 150, 390, 160, 320); }
        x.closePath(); fs(hairGrad());
        if (style === 'pony') { x.beginPath(); x.moveTo(420, 215); x.bezierCurveTo(540, 190, 580, 360, 520, 520); x.bezierCurveTo(505, 430, 470, 330, 425, 290); x.closePath(); fs(hairGrad()); ell(432, 250, 16, 22, 0.4); fs(trim, 3); }
        if (style === 'leaf') for (let i = 0; i < 9; i++) { const a = -2.9 + i * 0.33; ell(300 + Math.cos(a) * 160, 290 + Math.sin(a) * 150, 20, 44, a + 1.57); fs(i % 2 ? hair : shade(hair, 0.2), 3); }
      }
    }

    // ---------- neck, body, outfit ----------
    const torso = () => { x.beginPath(); x.moveTo(60, 800); x.bezierCurveTo(70, 650, 165, 580, 256, 552); x.lineTo(344, 552); x.bezierCurveTo(435, 580, 530, 650, 540, 800); x.closePath(); };
    const bodySkin = head === 'skull' ? '#ece6d6' : head === 'helm' ? steel : head === 'cosmic' ? '#2a1f5e' : skin;
    if (humanoid) {
      x.beginPath(); x.moveTo(266, 440); x.lineTo(262, 566); x.lineTo(338, 566); x.lineTo(334, 440); x.closePath(); fs(shade(bodySkin, -0.12));
      x.beginPath(); x.moveTo(266, 452); x.quadraticCurveTo(300, 500, 334, 452); x.lineTo(334, 440); x.lineTo(266, 440); x.closePath(); x.fillStyle = rgba(shade(bodySkin, -0.6), 0.45); x.fill();
      const fit = OUTFIT[kit];
      torso(); fs(cloth); x.save(); torso(); x.clip();
      g = x.createLinearGradient(0, 560, 0, 800); g.addColorStop(0, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(0,0,0,.35)'); x.fillStyle = g; x.fillRect(0, 540, 600, 260);
      if (fit === 'armor') {
        x.strokeStyle = rgba('#000000', 0.35); x.lineWidth = 4; x.beginPath(); x.moveTo(300, 590); x.lineTo(300, 800); x.moveTo(190, 700); x.quadraticCurveTo(300, 760, 410, 700); x.stroke();
        ell(300, 566, 78, 30); fs(shade(cloth, 0.25)); x.strokeStyle = trim; x.lineWidth = 5; x.beginPath(); x.ellipse(300, 566, 66, 22, 0, 0.2, 2.94); x.stroke();
        ell(300, 668, 20, 20); fs(el.color === '#e8c87a' ? trim : el.color, 3);
      } else if (fit === 'robe' || fit === 'mantle') {
        poly([[252, 548], [348, 548], [300, 668]]); fs(fit === 'mantle' ? '#f4efe2' : shade(bodySkin, -0.1), 3);
        x.strokeStyle = OUT; x.lineWidth = 20; x.beginPath(); x.moveTo(246, 548); x.lineTo(300, 676); x.lineTo(354, 548); x.stroke(); x.strokeStyle = trim; x.lineWidth = 13; x.stroke();
        ell(300, 690, 15, 15); fs(shade(el.color, 0.2), 3);
        if (kit === 'cosmic') for (let i = 0; i < 26; i++) { ell(70 + r() * 460, 590 + r() * 200, 2.2, 2.2); x.fillStyle = 'rgba(255,255,255,.85)'; x.fill(); }
        if (kit === 'medic') { x.fillStyle = '#2fbf71'; x.fillRect(398, 676, 44, 14); x.fillRect(413, 661, 14, 44); }
        if (kit === 'holy') { x.strokeStyle = trim; x.lineWidth = 6; x.beginPath(); x.moveTo(150, 690); x.lineTo(150, 800); x.moveTo(450, 690); x.lineTo(450, 800); x.stroke(); }
      } else if (fit === 'cloak') {
        x.strokeStyle = rgba('#000000', 0.3); x.lineWidth = 5; x.beginPath(); x.moveTo(300, 600); x.lineTo(280, 800); x.moveTo(200, 640); x.lineTo(170, 800); x.moveTo(400, 640); x.lineTo(430, 800); x.stroke();
      } else if (fit === 'coat') {
        poly([[270, 548], [330, 548], [322, 800], [278, 800]]); fs(kit === 'kitchen' ? '#ffffff' : '#f1ece0', 3);
        poly([[250, 550], [300, 640], [262, 760], [196, 620]]); fs(shade(cloth, 0.2)); poly([[350, 550], [300, 640], [338, 760], [404, 620]]); fs(shade(cloth, 0.2));
        [690, 740].forEach((by) => { ell(300, by, 7, 7); fs(trim, 2); });
      } else { // gi / tunic
        poly([[236, 556], [300, 690], [330, 690], [272, 548]]); fs(shade(cloth, 0.3), 3); poly([[364, 556], [300, 690], [270, 690], [328, 548]]); fs(shade(cloth, 0.3), 3);
        if (kit === 'beast') { x.fillStyle = shade(cloth, -0.3); for (let i = 0; i < 14; i++) { poly([[90 + i * 30, 640 + (i % 3) * 30], [102 + i * 30, 670 + (i % 3) * 30], [80 + i * 30, 668 + (i % 3) * 30]]); x.fill(); } }
      }
      x.restore(); torso(); x.lineWidth = 4; x.strokeStyle = OUT; x.stroke();
      if (fit === 'armor') both(() => { ell(128, 658, 88, 70, -0.35); const gr = x.createRadialGradient(100, 620, 10, 128, 658, 100); gr.addColorStop(0, shade(cloth, 0.5)); gr.addColorStop(1, shade(cloth, -0.25)); fs(gr);
        x.strokeStyle = trim; x.lineWidth = 6; x.beginPath(); x.ellipse(128, 658, 74, 56, -0.35, 3.4, 6); x.stroke(); if (evil || kit === 'heavy') { poly([[96, 590], [70, 520], [136, 578]]); fs(shade(cloth, 0.2)); } });
      if (fit === 'cloak') { ell(300, 556, 96, 40); fs(shade(mix(cloth, el.color, 0.35), 0.05)); x.strokeStyle = rgba('#000000', 0.3); x.lineWidth = 4; x.beginPath(); x.ellipse(300, 552, 70, 22, 0, 0.3, 2.84); x.stroke(); }
      if (fit === 'mantle') { x.strokeStyle = OUT; x.lineWidth = 62; x.beginPath(); x.moveTo(96, 706); x.quadraticCurveTo(180, 590, 262, 566); x.moveTo(504, 706); x.quadraticCurveTo(420, 590, 338, 566); x.stroke();
        x.strokeStyle = '#f7f3ea'; x.lineWidth = 54; x.stroke(); x.fillStyle = OUT; [[130, 668], [176, 622], [224, 592], [470, 668], [424, 622], [376, 592]].forEach((q) => { ell(q[0], q[1], 5, 9, 0.5); x.fill(); }); }
      if (weapon === 'shield') { ell(96, 780, 170, 170); const gr = x.createRadialGradient(60, 700, 20, 96, 780, 180); gr.addColorStop(0, shade(steel, 0.4)); gr.addColorStop(1, shade(steel, -0.35)); fs(gr, 6);
        ell(96, 780, 146, 146); x.strokeStyle = trim; x.lineWidth = 8; x.stroke(); ell(96, 780, 44, 44); fs(c.element === 'none' ? trim : el.color); }
    }

    // ---------- head ----------
    const face = () => { x.beginPath(); x.moveTo(178, 305); x.bezierCurveTo(172, 172, 428, 172, 422, 305); x.bezierCurveTo(424, 388, 374, 446, 300, 474); x.bezierCurveTo(226, 446, 176, 388, 178, 305); x.closePath(); };
    const skinD = shade(bodySkin, -0.28);
    if (humanoid) {
      // ears on the side of the head
      if (head === 'normal' || head === 'cosmic') both(() => {
        if (T.ears === 'elf') { poly([[186, 318], [92, 262], [190, 378]]); fs(bodySkin); poly([[176, 326], [122, 292], [180, 360]]); x.fillStyle = rgba(skinD, 0.6); x.fill(); }
        else if (T.ears === 'fin') { poly([[186, 310], [96, 250], [120, 320], [92, 372], [188, 380]]); fs(shade(T.scales || '#3bb5c4', 0.1)); x.strokeStyle = rgba('#000000', 0.3); x.lineWidth = 3; x.beginPath(); x.moveTo(180, 340); x.lineTo(108, 262); x.moveTo(180, 348); x.lineTo(104, 366); x.stroke(); }
        else if (T.ears === 'feather') { [0, 1, 2].forEach((i) => { ell(160 - i * 16, 300 + i * 22, 44, 14, -0.5 + i * 0.25); fs(shade(wingCol, -i * 0.12), 3); }); }
        else if (!T.ears || T.ears === 'horse') { ell(180, 348, 16, 26); fs(bodySkin); }
      });
      if (head === 'helm') {
        x.save(); x.translate(300, 320); x.scale(1.12, 1.1); x.translate(-300, -320); face(); g = x.createLinearGradient(170, 0, 430, 0); g.addColorStop(0, shade(steel, 0.3)); g.addColorStop(0.5, steel); g.addColorStop(1, shade(steel, -0.4)); fs(g, 5); x.restore();
        x.beginPath(); x.roundRect(200, 312, 200, 40, 10); x.fillStyle = '#0c0814'; x.fill(); x.fillRect(287, 340, 26, 110);
        x.save(); x.shadowColor = eyeCol; x.shadowBlur = 26; ell(250, 332, 22, evil ? 7 : 10); x.fillStyle = eyeCol; x.fill(); ell(350, 332, 22, evil ? 7 : 10); x.fill(); x.restore();
        x.strokeStyle = trim; x.lineWidth = 7; x.beginPath(); x.moveTo(300, 160); x.lineTo(300, 300); x.stroke();
        x.beginPath(); x.moveTo(300, 165); x.bezierCurveTo(330, 60, 470, 90, 500, 260); x.bezierCurveTo(440, 180, 380, 170, 318, 200); x.closePath(); fs(evil ? '#7a1028' : shade(el.color, -0.1));
        [[222, 420], [378, 420], [212, 290], [388, 290]].forEach((q) => { ell(q[0], q[1], 5, 5); fs(shade(steel, 0.4), 2); });
      } else if (head === 'skull') {
        face(); g = x.createLinearGradient(0, 180, 0, 480); g.addColorStop(0, '#f6f1e3'); g.addColorStop(1, '#cfc6ad'); fs(g, 5);
        [[246, 336], [354, 336]].forEach((q) => { ell(q[0], q[1], 38, 42); fs('#120c1c', 3); x.save(); x.shadowColor = eyeCol; x.shadowBlur = 24; ell(q[0], q[1] + 4, evil ? 9 : 12, evil ? 9 : 12); x.fillStyle = eyeCol; x.fill(); x.restore(); });
        poly([[300, 380], [316, 412], [300, 404], [284, 412]]); fs('#120c1c', 0);
        x.strokeStyle = OUT; x.lineWidth = 4; x.beginPath(); x.moveTo(246, 432); x.lineTo(354, 432); for (let i = 0; i <= 6; i++) { x.moveTo(246 + i * 18, 420); x.lineTo(246 + i * 18, 446); } x.stroke();
        x.lineWidth = 3; x.beginPath(); x.moveTo(330, 190); x.lineTo(346, 232); x.lineTo(332, 250); x.lineTo(350, 276); x.stroke();
        if (evil) { x.lineWidth = 9; x.beginPath(); x.moveTo(200, 276); x.lineTo(280, 300); x.moveTo(400, 276); x.lineTo(320, 300); x.stroke(); }
      } else {
        face();
        if (head === 'cosmic') { g = x.createLinearGradient(0, 180, 0, 480); g.addColorStop(0, '#1a1440'); g.addColorStop(1, '#4a2f8f'); fs(g); x.save(); face(); x.clip(); for (let i = 0; i < 40; i++) { ell(180 + r() * 240, 180 + r() * 290, r() * 2 + 0.6, r() * 2 + 0.6); x.fillStyle = `rgba(255,255,255,${0.4 + r() * 0.6})`; x.fill(); } x.restore(); }
        else { fs(bodySkin); x.save(); face(); x.clip();
          g = x.createLinearGradient(0, 200, 0, 480); g.addColorStop(0, rgba(skinD, 0.55)); g.addColorStop(0.3, rgba(skinD, 0)); g.addColorStop(0.8, rgba(skinD, 0)); g.addColorStop(1, rgba(skinD, 0.4)); x.fillStyle = g; x.fillRect(170, 170, 260, 310);
          if (T.bandages) { x.fillStyle = '#efe6c8'; x.strokeStyle = rgba('#000000', 0.35); x.lineWidth = 3; [[190, 0.08], [262, -0.06], [392, 0.05], [436, -0.08]].forEach((q) => { x.save(); x.translate(300, q[0]); x.rotate(q[1]); x.fillRect(-140, 0, 280, 30); x.strokeRect(-140, 0, 280, 30); x.restore(); }); }
          x.restore(); }
        // marks
        if (T.scales) both(() => { x.strokeStyle = T.scales; x.lineWidth = 4; for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(196 + (i % 3) * 17 + (i > 2 ? 8 : 0), 392 + (i > 2 ? 14 : 0), 9, 3.5, 5.9); x.stroke(); } });
        if (T.stripes) both(() => { x.fillStyle = rgba('#3a1a0a', 0.75); [[378, 0], [404, 6], [352, 4]].forEach((q) => { poly([[180, q[0]], [226 - q[1], q[0] + 8], [182, q[0] + 16]]); x.fill(); }); });
        if (T.cracks) { x.strokeStyle = /Magma/.test(p.race.name) ? '#ff8a2e' : rgba('#000000', 0.45); x.lineWidth = 3.5; x.beginPath(); x.moveTo(210, 220); x.lineTo(232, 262); x.lineTo(218, 286); x.lineTo(244, 312); x.moveTo(392, 398); x.lineTo(370, 420); x.lineTo(384, 440); x.moveTo(380, 210); x.lineTo(366, 240); x.stroke(); }
        if (T.stitches) { x.strokeStyle = rgba('#000000', 0.6); x.lineWidth = 3.5; x.beginPath(); x.moveTo(206, 384); x.lineTo(262, 420); for (let i = 0; i < 4; i++) { x.moveTo(212 + i * 14, 396 + i * 9 - 12); x.lineTo(204 + i * 14, 396 + i * 9 + 8); } x.stroke(); }
        if (T.seams) { x.strokeStyle = rgba('#000000', 0.45); x.lineWidth = 3; x.beginPath(); x.moveTo(268, 430); x.lineTo(264, 466); x.moveTo(332, 430); x.lineTo(336, 466); x.moveTo(184, 300); x.lineTo(214, 296); x.moveTo(416, 300); x.lineTo(386, 296); x.stroke(); }
        if ((kit === 'heavy' || p.alignment.name === 'Outlaw') && !T.faceless) { x.strokeStyle = rgba('#7a1f1f', 0.75); x.lineWidth = 5; x.beginPath(); x.moveTo(338, 272); x.lineTo(372, 398); x.stroke(); }

        // eyes, brows, nose, mouth
        if (!T.faceless) {
          const drawEye = (ex, ey, rw, rh, side) => {
            x.save(); ell(ex, ey, rw, rh); x.clip(); x.fillStyle = head === 'cosmic' ? '#0b0820' : '#ffffff'; x.fillRect(ex - rw, ey - rh, rw * 2, rh * 2);
            if (glowEyes || T.ghost) { x.shadowColor = eyeCol; x.shadowBlur = 20; ell(ex, ey + 3, rw * 0.66, rh * 0.82); const gr = x.createRadialGradient(ex, ey, 2, ex, ey, rw); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, eyeCol); x.fillStyle = gr; x.fill(); x.shadowBlur = 0;
              if (T.slit) { ell(ex, ey + 3, 3.5, rh * 0.7); x.fillStyle = OUT; x.fill(); } }
            else { ell(ex, ey + 4, rw * 0.64, rh * 0.86); const gr = x.createLinearGradient(0, ey - rh, 0, ey + rh); gr.addColorStop(0, shade(eyeCol, -0.7)); gr.addColorStop(0.55, eyeCol); gr.addColorStop(1, shade(eyeCol, 0.45)); x.fillStyle = gr; x.fill();
              ell(ex, ey + 4, T.slit ? 4 : rw * 0.27, rh * (T.slit ? 0.7 : 0.4)); x.fillStyle = '#120c1c'; x.fill();
              ell(ex - rw * 0.3, ey - rh * 0.32, rw * 0.22, rw * 0.22); x.fillStyle = '#fff'; x.fill(); ell(ex + rw * 0.28, ey + rh * 0.42, rw * 0.1, rw * 0.1); x.globalAlpha *= 0.8; x.fill(); x.globalAlpha /= 0.8; }
            x.fillStyle = rgba('#000000', 0.16); x.fillRect(ex - rw, ey - rh, rw * 2, rh * 0.45);
            const inner = ex - side * rw, outer = ex + side * rw; // side: -1 = eye on the left of the picture, its inner corner is to the right
            if (evil || moral === -1) { const drop = evil ? 0.05 : 0.35; poly([[inner + side * -8, ey - rh - 6], [outer + side * 8, ey - rh - 6], [outer + side * 8, ey - rh * 0.9], [inner - side * 8, ey - rh * drop]]); x.fillStyle = bodySkin; x.fill(); }
            x.restore();
            x.strokeStyle = OUT; x.lineWidth = 7;
            if (evil || moral === -1) { const drop = evil ? 0.05 : 0.35; x.beginPath(); x.moveTo(outer, ey - rh * 0.9); x.lineTo(inner, ey - rh * drop); x.stroke(); }
            else { x.beginPath(); x.ellipse(ex, ey, rw, rh, 0, 3.3, 6.12); x.stroke(); }
            x.lineWidth = 2.5; x.beginPath(); x.ellipse(ex, ey, rw, rh, 0, 0.5, 2.64); x.stroke();
            if (fem) { x.lineWidth = 4; x.beginPath(); x.moveTo(outer, ey - rh * 0.5); x.lineTo(outer + side * 13, ey - rh * 0.85); x.stroke(); }
            const by = ey - rh - 20; x.lineWidth = fem ? 5 : 8; x.strokeStyle = head === 'cosmic' ? shade(hair, 0.2) : shade(hair, -0.45); x.beginPath();
            x.moveTo(outer + side * 4, by + (evil ? -10 : good ? 6 : 0)); x.quadraticCurveTo(ex, by - (evil ? 0 : 9), inner - side * 2, by + (evil ? 20 : good ? -5 : 2)); x.stroke();
          };
          if (T.oneEye) drawEye(300, 332, 48, 42, 1);
          else { drawEye(245, 340, 31, fem ? 33 : 28, -1); drawEye(355, 340, 31, fem ? 33 : 28, 1); }
          if (T.extraEyes) [[212, 282], [388, 282], [262, 266], [338, 266]].forEach((q) => { ell(q[0], q[1], 11, 8); fs('#ffffff', 3); ell(q[0], q[1], 4.5, 6); fs(eyeCol, 0); });
          if (T.thirdEye) { ell(300, 258, 10, 17); fs('#ffffff', 3); ell(300, 258, 5, 11); x.save(); x.shadowColor = eyeCol; x.shadowBlur = 14; fs(eyeCol, 0); x.restore(); }
          if (T.crescent) { x.save(); x.shadowColor = '#fff1b0'; x.shadowBlur = 14; x.strokeStyle = '#fff1b0'; x.lineWidth = 5; x.beginPath(); x.arc(300, 256, 13, 0.9, 5.2); x.stroke(); x.restore(); }
          if (T.talisman) { x.save(); x.translate(300, 214); x.rotate(-0.06); x.fillStyle = '#f6dc6a'; x.fillRect(-22, 0, 44, 112); x.strokeStyle = OUT; x.lineWidth = 3; x.strokeRect(-22, 0, 44, 112); x.strokeStyle = '#c0392b'; x.lineWidth = 4; x.beginPath(); x.moveTo(0, 12); x.lineTo(0, 100); x.moveTo(-12, 30); x.lineTo(12, 30); x.moveTo(-12, 60); x.lineTo(12, 76); x.stroke(); x.restore(); }
          if (head !== 'cosmic') {
            x.strokeStyle = rgba(skinD, 0.9); x.lineWidth = 3.5; x.beginPath(); x.moveTo(302, 384); x.lineTo(296, 398); x.lineTo(304, 400); x.stroke();
            if ((good || fem) && !T.ghost) both(() => { ell(226, 396, 24, 11); x.fillStyle = 'rgba(255,110,140,.24)'; x.fill(); });
            x.strokeStyle = OUT; x.lineWidth = 4.5; x.beginPath();
            if (moral <= -3) { x.moveTo(256, 424); x.quadraticCurveTo(300, 462, 344, 420); x.quadraticCurveTo(300, 440, 256, 424); x.closePath(); x.fillStyle = '#ffffff'; x.fill(); }
            else if (evil) { x.moveTo(272, 432); x.quadraticCurveTo(310, 440, 338, 418); }
            else if (good) x.arc(300, 418, 24, 0.5, 2.64);
            else if (moral === 1) { x.moveTo(280, 430); x.quadraticCurveTo(300, 440, 320, 430); }
            else { x.moveTo(284, 432); x.lineTo(316, 432); }
            x.stroke();
            if (T.fangs) { poly([[278, 432], [286, 448], [292, 433]]); fs('#ffffff', 2); poly([[322, 432], [314, 448], [308, 433]]); fs('#ffffff', 2); }
            if (T.tusks) { poly([[266, 440], [258, 404], [280, 436]]); fs('#f4ecd4', 3); poly([[334, 440], [342, 404], [320, 436]]); fs('#f4ecd4', 3); }
            if (/Mindeater/.test(p.race.name)) [270, 290, 310, 330].forEach((tx, i) => { x.strokeStyle = OUT; x.lineWidth = 20; x.beginPath(); x.moveTo(tx, 430); x.quadraticCurveTo(tx + (i % 2 ? 22 : -22), 500, tx + (i - 1.5) * 12, 566); x.stroke(); x.strokeStyle = skin; x.lineWidth = 14; x.stroke(); });
          }
        }
        if (T.beard) { x.beginPath(); x.moveTo(200, 392); x.bezierCurveTo(210, 440, 250, 420, 300, 424); x.bezierCurveTo(350, 420, 390, 440, 400, 392); x.bezierCurveTo(420, 520, 350, 600, 300, 620); x.bezierCurveTo(250, 600, 180, 520, 200, 392); x.closePath(); fs(hairGrad());
          x.strokeStyle = OUT; x.lineWidth = 4; x.beginPath(); x.moveTo(280, 446); x.quadraticCurveTo(300, 456, 320, 446); x.stroke(); }
        if (/Ninja|Assassin|Plague Doctor/.test(p.cls.name) && !T.beard) { x.save(); face(); x.clip(); x.beginPath(); x.moveTo(170, 388); x.quadraticCurveTo(300, 364, 430, 388); x.lineTo(430, 480); x.lineTo(170, 480); x.closePath(); fs(shade(cloth, -0.1)); x.restore(); }
      }

      // ---------- fringe ----------
      if (hairy && style !== 'snakes' && style !== 'tentacle') {
        x.save(); if (style === 'flame') { x.shadowColor = hair; x.shadowBlur = 18; }
        x.beginPath(); x.moveTo(168, 318); x.bezierCurveTo(156, 158, 444, 158, 432, 318);
        if (style === 'bob' || (style === 'long' && r() < 0.5)) [[412, 300], [396, 318], [372, 296], [350, 316], [326, 294], [300, 314], [274, 294], [250, 316], [228, 296], [204, 318], [188, 300]].forEach((q) => x.lineTo(q[0], q[1]));
        else if (style === 'spiky' || style === 'flame' || style === 'leaf') [[418, 268], [398, 346], [366, 262], [338, 338], [306, 256], [282, 344], [250, 258], [224, 340], [196, 264], [184, 330]].forEach((q) => x.lineTo(q[0], q[1] + (r() - 0.5) * 16));
        else { const px = 260 + r() * 90; x.quadraticCurveTo(424, 330, 410, 372); x.quadraticCurveTo(400, 270, px, 214); x.quadraticCurveTo(210, 262, 190, 372); x.quadraticCurveTo(176, 330, 168, 318); }
        x.closePath(); fs(hairGrad()); x.restore();
        if (style === 'long' || style === 'bob' || style === 'pony') both(() => { x.beginPath(); x.moveTo(170, 300); x.quadraticCurveTo(140, 420, 178, style === 'long' ? 560 : 452); x.quadraticCurveTo(196, 420, 204, 310); x.closePath(); fs(hairGrad()); });
        x.strokeStyle = rgba(shade(hair, 0.65), 0.55); x.lineWidth = 9; x.beginPath(); x.moveTo(222, 232); x.quadraticCurveTo(300, 200, 378, 232); x.stroke();
        if (T.flower) { [0, 1, 2, 3, 4].forEach((i) => { ell(392 + Math.cos(i * 1.257) * 15, 236 + Math.sin(i * 1.257) * 15, 12, 12); fs('#ff8fb8', 3); }); ell(392, 236, 8, 8); fs('#ffe45c', 2); }
      }

      // ---------- ears / horns / headgear on top ----------
      const earCol = head === 'cosmic' ? shade(el.color, 0.2) : hairy ? hair : bodySkin;
      const topEars = () => both(() => {
        if (T.ears === 'cat' || T.ears === 'fox' || T.ears === 'wolf') { const tall2 = T.ears === 'fox' ? 34 : T.ears === 'wolf' ? 14 : 0; poly([[188, 250], [186 - tall2 * 0.3, 118 - tall2], [270, 196]]); fs(earCol); poly([[204, 230], [200 - tall2 * 0.2, 148 - tall2 * 0.7], [250, 204]]); fs(T.ears === 'wolf' ? shade(earCol, 0.35) : '#ffc2d1', 0);
          if (T.ears === 'fox') { poly([[186 - tall2 * 0.3, 118 - tall2], [192, 152], [214, 140]]); fs('#2b2233', 0); } }
        else if (T.ears === 'rabbit') { ell(232, 110, 30, 100, -0.16); fs(earCol); ell(232, 116, 14, 76, -0.16); fs('#ffc2d1', 0); }
        else if (T.ears === 'bear') { ell(204, 196, 40, 40); fs(earCol); ell(204, 198, 20, 20); fs(shade(earCol, -0.3), 0); }
        else if (T.ears === 'rat') { ell(176, 220, 52, 52); fs(shade(skin, -0.05)); ell(176, 220, 34, 34); fs('#ffc2d1', 0); }
        else if (T.ears === 'horse') { poly([[204, 226], [188, 140], [246, 198]]); fs(earCol); }
      });
      const hornCol = T.horns === 'antler' ? '#c9a56a' : T.horns === 'uni' ? '#fff3c4' : evil ? '#2a2233' : '#e8dcc0';
      const horns = () => {
        if (!T.horns) return;
        if (T.horns === 'uni') { poly([[282, 226], [300, 70], [318, 226]]); const gr = x.createLinearGradient(282, 0, 318, 0); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#f0d48a'); fs(gr); x.strokeStyle = rgba('#8a6a2a', 0.6); x.lineWidth = 3; x.beginPath(); for (let i = 0; i < 5; i++) { x.moveTo(288 + i * 2, 206 - i * 28); x.lineTo(314 - i * 2, 192 - i * 28); } x.stroke(); return; }
        both(() => {
          x.beginPath();
          if (T.horns === 'curved') { x.moveTo(212, 232); x.bezierCurveTo(150, 220, 110, 150, 150, 70); x.bezierCurveTo(150, 140, 190, 180, 250, 196); }
          else if (T.horns === 'dragon') { x.moveTo(204, 240); x.bezierCurveTo(150, 190, 110, 130, 62, 84); x.bezierCurveTo(140, 110, 210, 150, 266, 196); }
          else if (T.horns === 'oni') { x.moveTo(222, 226); x.lineTo(214, 124); x.lineTo(262, 204); }
          else if (T.horns === 'small') { x.moveTo(226, 222); x.lineTo(222, 176); x.lineTo(252, 206); }
          else if (T.horns === 'bull') { x.moveTo(200, 250); x.bezierCurveTo(120, 260, 70, 220, 76, 140); x.bezierCurveTo(100, 200, 150, 214, 214, 210); }
          else if (T.horns === 'ram') { x.moveTo(210, 226); x.bezierCurveTo(120, 190, 90, 290, 150, 330); x.bezierCurveTo(196, 350, 206, 300, 172, 294); x.bezierCurveTo(140, 270, 170, 232, 232, 258); }
          else { x.strokeStyle = OUT; x.lineWidth = 20; x.moveTo(226, 214); x.quadraticCurveTo(190, 150, 150, 60); x.moveTo(196, 150); x.lineTo(130, 130); x.moveTo(176, 110); x.lineTo(206, 56); x.stroke(); x.strokeStyle = hornCol; x.lineWidth = 12; x.stroke(); return; }
          x.closePath(); const gr = x.createLinearGradient(60, 60, 250, 240); gr.addColorStop(0, shade(hornCol, 0.3)); gr.addColorStop(1, shade(hornCol, -0.3)); fs(gr);
        });
      };
      const halo = () => {
        if (!T.halo || T.halo === 'big' || tall) return;
        x.save(); x.shadowColor = evil ? '#ff3b55' : '#ffe9a8'; x.shadowBlur = 34; x.strokeStyle = T.halo === 'broken' ? '#8a7a55' : '#ffe9a8'; x.lineWidth = 13;
        if (T.halo === 'broken') { x.translate(300, 118); x.rotate(-0.16); x.beginPath(); x.ellipse(0, 0, 104, 24, 0, 0.5, 2.5); x.stroke(); x.beginPath(); x.ellipse(0, 0, 104, 24, 0, 3.0, 4.5); x.stroke(); x.beginPath(); x.ellipse(0, 0, 104, 24, 0, 5.0, 6.0); x.stroke(); }
        else { x.beginPath(); x.ellipse(300, 112, 104, 24, 0, 0, 6.2832); x.stroke(); x.shadowBlur = 0; x.strokeStyle = '#ffffff'; x.lineWidth = 3; x.beginPath(); x.ellipse(300, 110, 104, 24, 0, 3.4, 6); x.stroke(); }
        x.restore();
      };
      const hat = () => {
        const dark = evil ? '#22202c' : shade(cloth0, -0.25);
        if (gear === 'crown') { x.beginPath(); x.moveTo(206, 226); x.lineTo(190, 118); x.lineTo(242, 172); x.lineTo(270, 96); x.lineTo(300, 166); x.lineTo(330, 96); x.lineTo(358, 172); x.lineTo(410, 118); x.lineTo(394, 226); x.quadraticCurveTo(300, 196, 206, 226); x.closePath();
          const gr = x.createLinearGradient(0, 96, 0, 226); gr.addColorStop(0, evil ? '#5a5a6a' : '#fff1b0'); gr.addColorStop(1, evil ? '#22202c' : '#c9973f'); fs(gr);
          [[270, 96], [330, 96], [190, 118], [410, 118]].forEach((q) => { ell(q[0], q[1], 9, 9); fs(evil ? '#ff3b55' : '#ffffff', 3); }); ell(300, 200, 13, 15); fs(evil ? '#ff3b55' : shade(el.color, 0.1), 3); }
        else if (gear === 'wizard') { x.beginPath(); x.moveTo(196, 212); x.bezierCurveTo(240, 120, 280, 60, 372, 10); x.bezierCurveTo(350, 80, 380, 150, 404, 212); x.closePath(); fs(dark); ell(300, 214, 186, 34); fs(dark);
          x.strokeStyle = trim; x.lineWidth = 12; x.beginPath(); x.moveTo(206, 196); x.quadraticCurveTo(300, 222, 396, 196); x.stroke(); ell(300, 208, 13, 13); fs(shade(el.color, 0.2), 3); }
        else if (gear === 'chef') { [[250, 110, 52], [300, 88, 60], [352, 110, 52]].forEach((q) => { ell(q[0], q[1], q[2], q[2]); fs('#ffffff'); }); x.beginPath(); x.roundRect(222, 128, 156, 82, 8); fs('#ffffff'); }
        else if (gear === 'straw') { x.beginPath(); x.moveTo(214, 208); x.bezierCurveTo(220, 110, 380, 110, 386, 208); x.closePath(); fs('#e3c26a'); ell(300, 212, 200, 36); fs('#e9cd7c'); x.strokeStyle = '#a8742a'; x.lineWidth = 8; x.beginPath(); x.moveTo(218, 196); x.quadraticCurveTo(300, 216, 382, 196); x.stroke(); }
        else if (gear === 'tricorn') { x.beginPath(); x.moveTo(120, 218); x.quadraticCurveTo(150, 130, 300, 108); x.quadraticCurveTo(450, 130, 480, 218); x.quadraticCurveTo(300, 150, 120, 218); x.closePath(); fs('#22202c');
          x.beginPath(); x.moveTo(120, 218); x.quadraticCurveTo(300, 150, 480, 218); x.quadraticCurveTo(300, 250, 120, 218); x.closePath(); fs('#2f2c3c'); x.strokeStyle = trim; x.lineWidth = 5; x.beginPath(); x.moveTo(132, 216); x.quadraticCurveTo(300, 158, 468, 216); x.stroke(); ell(300, 176, 14, 14); fs('#f4f0e6', 3); }
        else if (gear === 'cowboy') { x.beginPath(); x.moveTo(218, 206); x.bezierCurveTo(220, 100, 280, 120, 300, 136); x.bezierCurveTo(320, 120, 380, 100, 382, 206); x.closePath(); fs('#6b4a2b'); x.beginPath(); x.moveTo(96, 190); x.quadraticCurveTo(300, 262, 504, 190); x.quadraticCurveTo(300, 226, 96, 190); x.closePath(); fs('#7a5632');
          x.strokeStyle = OUT; x.lineWidth = 16; x.beginPath(); x.moveTo(222, 198); x.quadraticCurveTo(300, 216, 378, 198); x.stroke(); x.strokeStyle = trim; x.lineWidth = 9; x.stroke(); }
        else if (gear === 'jester') { both((s) => { x.beginPath(); x.moveTo(300, 226); x.bezierCurveTo(280, 120, 200, 60, 110, 110); x.bezierCurveTo(170, 130, 190, 180, 196, 236); x.closePath(); fs(s > 0 ? '#c0392b' : '#3d3a9e'); ell(108, 112, 14, 14); fs('#ffd76a', 3); }); }
        else if (gear === 'mushroom') { x.beginPath(); x.moveTo(90, 250); x.bezierCurveTo(80, 40, 520, 40, 510, 250); x.quadraticCurveTo(300, 210, 90, 250); x.closePath(); fs('#d7263d'); [[180, 140, 26], [300, 100, 32], [410, 150, 24], [240, 200, 14], [370, 205, 14]].forEach((q) => { ell(q[0], q[1], q[2], q[2] * 0.8); fs('#fff6e6', 0); }); }
        else if (gear === 'lephat') { x.beginPath(); x.roundRect(226, 60, 148, 150, 8); fs('#2f8f4a'); ell(300, 212, 150, 26); fs('#2f8f4a'); x.fillStyle = '#1b1426'; x.fillRect(226, 160, 148, 30); x.beginPath(); x.roundRect(282, 154, 36, 42, 4); fs('#ffd76a', 3); }
        else if (gear === 'redcap') { x.beginPath(); x.moveTo(176, 250); x.bezierCurveTo(170, 90, 430, 90, 424, 250); x.quadraticCurveTo(300, 206, 176, 250); x.closePath(); fs('#b3162b'); }
        else if (gear === 'headband') { x.strokeStyle = OUT; x.lineWidth = 30; x.beginPath(); x.moveTo(176, 262); x.quadraticCurveTo(300, 236, 424, 262); x.stroke(); x.strokeStyle = evil ? '#22202c' : '#d7263d'; x.lineWidth = 22; x.stroke();
          poly([[420, 256], [520, 300], [500, 330], [424, 280]]); fs(evil ? '#22202c' : '#d7263d', 3); poly([[420, 262], [490, 370], [462, 380], [416, 286]]); fs(evil ? '#22202c' : '#d7263d', 3); }
        else if (gear === 'goggles') { x.strokeStyle = OUT; x.lineWidth = 24; x.beginPath(); x.moveTo(176, 240); x.quadraticCurveTo(300, 212, 424, 240); x.stroke(); x.strokeStyle = '#4a3426'; x.lineWidth = 16; x.stroke();
          [[252, 228], [348, 228]].forEach((q) => { ell(q[0], q[1], 36, 30); fs('#8a6a3a'); ell(q[0], q[1], 26, 21); const gr = x.createLinearGradient(q[0] - 20, q[1] - 20, q[0] + 20, q[1] + 20); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, el.color); fs(gr, 3); }); }
        else if (gear === 'flower') { for (let i = 0; i < 9; i++) { const fx = 196 + i * 26, fy = 236 - Math.sin((i / 8) * 3.14) * 26; ell(fx, fy, 15, 15); fs(['#ff8fb8', '#ffe45c', '#ffffff', '#b97bff'][i % 4], 3); ell(fx, fy, 5, 5); fs('#ffb52e', 0); } }
        else if (gear === 'circlet') { x.strokeStyle = OUT; x.lineWidth = 11; x.beginPath(); x.moveTo(184, 268); x.quadraticCurveTo(300, 240, 416, 268); x.stroke(); x.strokeStyle = trim; x.lineWidth = 6; x.stroke(); poly([[300, 238], [314, 260], [300, 284], [286, 260]]); x.save(); x.shadowColor = el.color; x.shadowBlur = 16; fs(shade(el.color, 0.2), 3); x.restore(); }
      };
      const up = head === 'slime' ? 100 : 0;
      x.save(); x.translate(0, up); horns(); hat(); topEars(); halo(); x.restore();
    }
    if (!humanoid) { x.save(); x.translate(0, 96); const hg = headgearOf(p.cls, p.race);
      if (hg === 'crown') { x.beginPath(); x.moveTo(236, 216); x.lineTo(226, 140); x.lineTo(262, 176); x.lineTo(300, 120); x.lineTo(338, 176); x.lineTo(374, 140); x.lineTo(364, 216); x.closePath(); fs(evil ? '#3a3a4a' : '#ffd76a'); }
      else if (hg === 'wizard') { poly([[226, 214], [330, 50], [374, 214]]); fs(shade(cloth0, -0.25)); ell(300, 214, 120, 22); fs(shade(cloth0, -0.25)); }
      else if (hg) { ell(300, 206, 70, 20); fs(cloth); ell(300, 190, 44, 30); fs(cloth); }
      if (T.halo) { x.strokeStyle = '#ffe9a8'; x.lineWidth = 10; x.beginPath(); x.ellipse(300, 150, 80, 18, 0, 0, 6.2832); x.stroke(); }
      x.restore(); }
    x.globalAlpha = 1;

    // ---------- foreground ----------
    motes(6 + c.rankIndex * 2, true);
    if (bare) return; // the vignette below belongs to the full card picture
    if (evil) { g = x.createLinearGradient(0, 500, 0, 800); g.addColorStop(0, 'rgba(120,0,30,0)'); g.addColorStop(1, 'rgba(120,0,30,.35)'); x.fillStyle = g; x.fillRect(0, 500, 600, 300); }
    g = x.createRadialGradient(300, 360, 220, 300, 400, 560); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(4,2,10,.7)'); x.fillStyle = g; x.fillRect(0, 0, 600, 800);
  }

  root.WOF_ART = { paint, traitsOf };
})(typeof window !== 'undefined' ? window : globalThis);
