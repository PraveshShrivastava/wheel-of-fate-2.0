/* Wheel of Fate — anime comparison database: shared vocabulary and row parser.
   One character (or one story stage of a character) per line, 18 fields separated by "|":

   name | franchise | stage | species | cat | original class or occupation | kit | final identity or title |
   role | power source | tier | tags | STR VIT AGI INT MAG HEA CHA LUK | moral | personality | strengths | weaknesses | feat

   - cat, kit, role, tier and every tag must come from the lists below (they are what the matcher compares).
   - The eight numbers are ESTIMATED COMPARISON SCORES (1-100) made up by this app for matching. They are not official stats.
   - tier is a broad, uncertain cross-series bracket, not a canon ranking.
   - moral runs from -3 (monstrous) to 3 (saintly). */
(function (root) {
  const CATS = ['Mortal', 'Giantkin', 'Beastkin', 'Dragon', 'Celestial', 'Fiend', 'Undead', 'Beast', 'Aquatic', 'Construct', 'Elemental', 'Fey', 'Cosmic'];
  const KITS = ['blade', 'polearm', 'heavy', 'guard', 'bow', 'stealth', 'rogue', 'arcane', 'dark', 'holy', 'nature', 'martial', 'gun', 'craft', 'medic', 'mind', 'song', 'trade', 'rule', 'beast', 'farm', 'kitchen', 'cosmic'];
  const ROLES = ['striker', 'tank', 'skirmisher', 'assassin', 'caster', 'controller', 'support', 'summoner', 'commander', 'wildcard'];
  const TIERS = ['street', 'superhuman', 'city', 'mountain', 'continental', 'planetary', 'cosmic'];
  const TAGS = ('fire water earth wind lightning ice light dark nature void time space gravity blood soul death life chaos order shadow illusion poison metal sound crystal star moon sun ' +
    'sword fist gun bow spear axe shield staff magic summon heal stealth speed strength durability regen intellect tactics leader transform copy psychic tech beast demon divine undead dragon luck charisma ' +
    'barrier curse alchemy puppet immortal sense trickster willpower growth absorb seal teleport flight aura explosion precision weaponmaster').split(' ');
  const STATS = ['STR', 'VIT', 'AGI', 'INT', 'MAG', 'HEA', 'CHA', 'LUK'];
  function parse(raw) {
    const out = [], errors = [];
    raw.forEach((block) => block.split('\n').map((l) => l.trim()).filter(Boolean).forEach((line) => {
      const f = line.split('|').map((x) => x.trim());
      const err = (m) => errors.push(`${f[0] || '?'}: ${m}`);
      if (f.length !== 18) return err(`has ${f.length} fields, needs 18`);
      const nums = f[12].split(/\s+/).map(Number), tags = f[11].split(/\s+/).filter(Boolean);
      if (!CATS.includes(f[4])) err('bad cat ' + f[4]);
      if (!KITS.includes(f[6])) err('bad kit ' + f[6]);
      if (!ROLES.includes(f[8])) err('bad role ' + f[8]);
      if (!TIERS.includes(f[10])) err('bad tier ' + f[10]);
      tags.forEach((t) => TAGS.includes(t) || err('bad tag ' + t));
      if (tags.length < 3) err('needs at least 3 tags');
      if (nums.length !== 8 || nums.some((n) => !(n >= 1 && n <= 100))) err('needs 8 scores between 1 and 100');
      if (!/^-?[0-3]$/.test(f[13])) err('bad moral ' + f[13]);
      [0, 1, 2, 3, 5, 7, 9, 14, 15, 16, 17].forEach((i) => f[i] || err('empty field ' + (i + 1)));
      const scores = {}; STATS.forEach((k, i) => (scores[k] = nums[i]));
      out.push({ id: (f[0] + '-' + f[2]).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), name: f[0], franchise: f[1], stage: f[2], species: f[3], cat: f[4], archetype: f[5], kit: f[6], identity: f[7],
        role: f[8], source: f[9], tier: f[10], tags, scores, moral: +f[13], personality: f[14], strengths: f[15], weaknesses: f[16], feat: f[17] });
    }));
    const seen = new Set(); out.forEach((e) => { if (seen.has(e.id)) errors.push('duplicate ' + e.id); seen.add(e.id); });
    return { list: out, errors };
  }
  root.WOF_ANIME_SCHEMA = { CATS, KITS, ROLES, TIERS, TAGS, parse };
})(typeof window !== 'undefined' ? window : globalThis);
