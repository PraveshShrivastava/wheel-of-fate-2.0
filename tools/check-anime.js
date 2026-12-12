// node tools/check-anime.js [file ...]  — validates anime database files (all js/anime-*.js when no file is given).
const fs = require('fs'), path = require('path');
require('../js/anime-schema.js');
const dir = path.join(__dirname, '..', 'js');
const files = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(dir).filter((f) => /^anime-[a-z]\.js$/.test(f)).map((f) => path.join(dir, f));
globalThis.WOF_ANIME_RAW = [];
files.forEach((f) => require(path.resolve(f)));
const { list, errors } = globalThis.WOF_ANIME_SCHEMA.parse(globalThis.WOF_ANIME_RAW);
const names = new Set(list.map((e) => e.name + ' / ' + e.franchise)), fr = {};
list.forEach((e) => (fr[e.franchise] = (fr[e.franchise] || new Set()).add(e.name)));
console.log(`${list.length} rows, ${names.size} distinct characters, ${Object.keys(fr).length} franchises`);
console.log(Object.entries(fr).sort((a, b) => b[1].size - a[1].size).map(([k, v]) => `${k} ${v.size}`).join(' | '));
console.log(errors.length ? 'PROBLEMS:\n' + errors.join('\n') : 'no problems');
process.exit(errors.length ? 1 : 0);
