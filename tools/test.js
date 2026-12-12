// node tools/test.js — automated checks for Wheel of Fate 2.0. Exits with code 1 if anything fails.
const path = require('path'), fs = require('fs');
const js = (f) => require(path.join(__dirname, '..', 'js', f));
['data.js', 'engine.js', 'codex.js', 'anime-schema.js'].forEach(js);
fs.readdirSync(path.join(__dirname, '..', 'js')).filter((f) => /^anime-[a-z]\.js$/.test(f)).forEach(js);
js('fate.js');
const { WOF_DATA: D, WOF: W, WOF2: F, WOF_CODEX: K, WOF_ANIME_SCHEMA: AS } = globalThis;
let failed = 0;
const check = (name, ok, detail) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`); if (!ok) failed++; };
const rng = F.seeded(20261212);
const N = 40000, chars = [];
for (let i = 0; i < N; i++) chars.push(F.generate('T' + i, rng));

// 1. gender: about 50/50 overall, and not shifted by race category, class kit, rank or rarity
const share = (list) => list.filter((c) => c.gender === 'female').length / list.length;
const all = share(chars);
check('gender is about 50/50 overall', Math.abs(all - 0.5) < 0.01, `${(all * 100).toFixed(2)}% female of ${N}`);
const groups = (fn) => { const g = {}; chars.forEach((c) => (g[fn(c)] = g[fn(c)] || []).push(c)); return Object.entries(g).filter(([, l]) => l.length >= 400); };
const worst = (fn) => groups(fn).map(([k, l]) => [k, share(l), l.length, Math.abs(share(l) - 0.5) / (0.5 / Math.sqrt(l.length))]).sort((a, b) => b[3] - a[3])[0];
[['race category', (c) => W.picksOf(c).race.cat], ['class kit', (c) => W.picksOf(c).cls.kit], ['rank', (c) => c.rank], ['rarity', (c) => c.rarity.key], ['first ability', (c) => c.abilities.primary[0]], ['alignment', (c) => c.picks.alignment]].forEach(([label, fn]) => {
  const w = worst(fn); check(`gender does not depend on ${label}`, w[3] < 4, `largest deviation: ${w[0]} ${(w[1] * 100).toFixed(1)}% female (n=${w[2]}, ${w[3].toFixed(1)} standard errors)`);
});
const pairs = new Set(chars.map((c) => c.picks.race + '|' + c.gender)), races = new Set(chars.map((c) => c.picks.race));
check('no race is gender-locked', [...races].filter((r) => chars.filter((c) => c.picks.race === r).length >= 30).every((r) => pairs.has(r + '|male') && pairs.has(r + '|female')));

// 2. generation modes
const locks = { race: 'Orc', cls: 'Doctor' };
const guided = Array.from({ length: 300 }, (_, i) => F.generate('G' + i, rng, { locks }));
check('Guided Fate keeps locked wheels', guided.every((c) => c.picks.race === 'Orc' && c.picks.cls === 'Doctor'));
check('Guided Fate still randomises the rest', new Set(guided.map((c) => c.picks.origin)).size > 20 && new Set(guided.map((c) => c.picks.talent)).size > 20);
const custom = Array.from({ length: 300 }, (_, i) => F.generate('C' + i, rng, { locks: { race: 'Human', alignment: D.alignments[0].name }, gender: 'female', bloodline: 'dragon-blooded', affinities: ['ice', 'time'], abilities: ['time-stop', 'healing-light'], sub: K.KIT.arcane.subs[0].id, weapon: 'Crystal Orb' }));
check('Custom Fate respects every chosen field', custom.every((c) => c.gender === 'female' && c.bloodline === 'dragon-blooded' && c.affinities[0] === 'ice' && c.affinities[1] === 'time' &&
  [...c.abilities.primary, ...c.abilities.secondary].includes('time-stop') && [...c.abilities.primary, ...c.abilities.secondary].includes('healing-light') && c.picks.race === 'Human' && / Crystal Orb$/.test(c.weapon)));
check('Custom Fate randomises unset fields', new Set(custom.map((c) => c.picks.cls)).size > 30);

// 3. identity fields are separate
const fields = ['gender', 'sub', 'bloodline', 'affinities', 'abilities', 'role', 'source', 'identity', 'style', 'level', 'potential', 'guild', 'rarity', 'fate', 'threat', 'scene', 'persona', 'evolution', 'strengths', 'weaknesses', 'armor', 'faction'];
check('every character has every 2.0 field', chars.every((c) => fields.every((f) => c[f] != null)));
check('class and combat identity are different things', chars.filter((c) => c.identity !== c.picks.cls).length / N > 0.95);
const strongLowPot = chars.filter((c) => c.rankIndex >= 4 && c.potential.overall <= 25).length, weakHighPot = chars.filter((c) => c.rankIndex <= 1 && c.potential.overall >= 80).length;
check('power and potential are independent', strongLowPot > 20 && weakHighPot > 20, `${weakHighPot} weak-but-gifted, ${strongLowPot} strong-but-capped`);
check('guild rank is not just power', chars.filter((c) => c.guild.key !== (c.rankIndex > 8 ? 'SSS' : c.rank)).length / N > 0.1);
const dist = (fn) => { const o = {}; chars.forEach((c) => (o[fn(c)] = (o[fn(c)] || 0) + 1)); return Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(100 * v / N).toFixed(v / N < 0.01 ? 2 : 1)}%`).join(' | '); };
console.log('  rank:   ' + D.RANKS.map((r) => `${r.key} ${(100 * chars.filter((c) => c.rank === r.key).length / N).toFixed(2)}%`).join(' | '));
console.log('  rarity: ' + K.RARITY8.map((r) => `${r.name} ${(100 * chars.filter((c) => c.rarity.key === r.key).length / N).toFixed(2)}%`).join(' | '));
console.log('  fate:   ' + dist((c) => c.fate));
check('the first seven rarity tiers all occur in 40,000 rolls', K.RARITY8.slice(0, 7).every((r) => chars.some((c) => c.rarity.key === r.key)));
check('every fate rating occurs', K.FATES.every((f) => chars.some((c) => c.fate === f.id)), K.FATES.filter((f) => !chars.some((c) => c.fate === f.id)).map((f) => f.name).join(', '));
check('every ability can be rolled', K.ABILITIES.every((a) => chars.some((c) => [...c.abilities.primary, ...c.abilities.secondary].includes(a.id))));
check('backdrops vary with affinity and identity', new Set(chars.map((c) => c.scene + '/' + c.affinities[0])).size > 150);

// 4. old saves
const old = W.generate('Old', rng), before = JSON.stringify(old.stats); F.upgrade(old);
check('version-1 characters upgrade without their stats changing', old.v === 2 && JSON.stringify(old.stats) === before && !!old.identity);

// 5. codex data
const dup = (list) => list.map((x) => x.id).filter((id, i, a) => a.indexOf(id) !== i);
const tables = ['AFFINITIES', 'ABILITIES', 'BLOODLINES', 'ARTIFACTS', 'ARMOR', 'BLESSINGS', 'CURSES', 'FACTIONS', 'PROFESSIONS', 'TITLES', 'FATES', 'HIDDEN', 'TRANSFORMS', 'STYLES', 'SCENES', 'MONSTER_CLASSES'];
check('codex ids are unique', tables.every((t) => !dup(K[t]).length), tables.map((t) => `${t} ${K[t].length}`).join(', '));
check('every class kit and race category has 2.0 data', D.classes.every((c) => K.KIT[c.kit]) && D.races.every((r) => K.CAT[r.cat]), `${D.races.length} races, ${D.classes.length} classes, ${Object.values(K.KIT).reduce((a, k) => a + k.subs.length, 0)} subclasses`);
check('codex tags use the shared vocabulary', [...K.ABILITIES, ...K.BLOODLINES].every((a) => a.tags.every((t) => AS.TAGS.includes(t))));

// 6. anime database
const parsed = AS.parse(globalThis.WOF_ANIME_RAW), people = new Set(parsed.list.map((e) => e.name + '/' + e.franchise)), fr = new Set(parsed.list.map((e) => e.franchise));
check('anime database has at least 300 distinct characters', people.size >= 300, `${people.size} characters, ${parsed.list.length} rows with story stages, ${fr.size} franchises`);
check('anime database rows are valid', !parsed.errors.length, parsed.errors.slice(0, 3).join('; '));
const jw = parsed.list.filter((e) => /Jin-?Woo/i.test(e.name));
check('progression stages are kept apart', jw.length >= 2 && new Set(jw.map((e) => e.identity)).size >= 2, jw.map((e) => `${e.stage}: ${e.archetype} → ${e.identity}`).join(' / '));
const sample = chars.slice(0, 400).map((c) => F.match(c, 5));
check('matching returns five explained results', sample.every((m) => m.length === 5 && m.every((x) => x.reasons.length && x.pct > 0 && x.pct <= 100)));
check('matching is not random', JSON.stringify(F.match(chars[0], 5).map((m) => m.entry.id)) === JSON.stringify(F.match(chars[0], 5).map((m) => m.entry.id)) && new Set(sample.map((m) => m[0].entry.id)).size > 60, `${new Set(sample.map((m) => m[0].entry.id)).size} different best matches across 400 characters`);

// 7. battle
let stronger = 0, upsets = 0, lines = 0, fxSeen = new Set(), reach = 0; const M = 1500;
for (let i = 0; i < M; i++) { const a = chars[i], b = chars[i + M], r = F.battle(a, b, rng); const hi = a.power >= b.power ? a : b; if (r.winner === hi.id) stronger++; else upsets++; lines += r.log.length;
  r.log.forEach((l) => { if (l.fx) fxSeen.add(l.fx); if (l.result === 'hit' || l.result === 'crit') reach++; }); if (!r.why.length) failed++; }
check('stronger character usually wins, upsets happen', stronger / M > 0.65 && upsets / M > 0.05, `${(100 * stronger / M).toFixed(1)}% to the stronger side, ${(lines / M).toFixed(1)} events per fight`);
check('battle uses many different effects', fxSeen.size >= 15, [...fxSeen].join(' '));
check('attacks carry who, what and the result on the target', reach > M * 3);
const o = F.odds(chars[1], chars[2]); check('odds are stable for a given pair', o === F.odds(chars[1], chars[2]) && o >= 0 && o <= 100);

console.log(failed ? `\n${failed} check(s) FAILED` : '\nall checks passed');
process.exit(failed ? 1 : 0);
