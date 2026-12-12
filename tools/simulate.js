// Balance check: node tools/simulate.js  — rolls 100,000 characters and prints the spread.
require('../js/data.js');
require('../js/engine.js');
const { WOF, WOF_DATA: D } = globalThis;
const N = 100000;
const ranks = {}, threads = {};
let humanBerserker = { STR: 0, INT: 0, n: 0 }, orcDoctor = { STR: 0, HEA: 0, VIT: 0, n: 0 };
for (let i = 0; i < N; i++) {
  const c = WOF.generate('Test', Math.random);
  ranks[c.rank] = (ranks[c.rank] || 0) + 1;
  c.threads.forEach((t) => (threads[t.name] = (threads[t.name] || 0) + 1));
}
const fixed = (race, cls, into) => {
  for (let i = 0; i < 5000; i++) {
    const p = { origin: WOF.find('origins', 'Unknown'), race: WOF.find('races', race), talent: WOF.find('talents', 'Average'), cls: WOF.find('classes', cls), alignment: WOF.find('alignments', 'Neutral') };
    const c = WOF.build('T', p, Math.random);
    Object.keys(into).forEach((k) => k !== 'n' && (into[k] += c.stats[k]));
    into.n++;
  }
  return Object.fromEntries(Object.entries(into).filter(([k]) => k !== 'n').map(([k, v]) => [k, +(v / into.n).toFixed(1)]));
};
console.log('pool sizes:', ['origins', 'races', 'talents', 'classes', 'alignments'].map((k) => `${k} ${D[k].length}`).join(', '));
console.log('rank spread (%):', D.RANKS.map((r) => `${r.key} ${(100 * (ranks[r.key] || 0) / N).toFixed(2)}`).join(' | '));
console.log('thread rate (%):', Object.entries(threads).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(100 * v / N).toFixed(2)}`).join(' | '));
console.log('avg Human Berserker:', fixed('Human', 'Berserker', humanBerserker));
console.log('avg Orc Doctor:', fixed('Orc', 'Doctor', orcDoctor));
const bad = [];
D.classes.forEach((c) => { if (!D.KITS[c.kit]) bad.push('kit ' + c.name); [...c.primary, ...c.secondary, ...c.weak].forEach((s) => D.STATS.includes(s) || bad.push('stat ' + c.name + ' ' + s)); });
D.races.forEach((r) => { if (!D.CATEGORIES[r.cat]) bad.push('cat ' + r.name); if (Object.values(r.stats).some((v) => !(v > 0))) bad.push('stats ' + r.name); });
['origins', 'races', 'talents', 'classes', 'alignments'].forEach((k) => { const seen = new Set(); D[k].forEach((x) => { if (seen.has(x.name)) bad.push('dup ' + k + ' ' + x.name); seen.add(x.name); if (!(x.weight > 0)) bad.push('weight ' + x.name); }); });
console.log('data problems:', bad.length ? bad : 'none');
