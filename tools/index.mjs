#!/usr/bin/env node
// Writes game/index.js, the list of everything the game loads by itself. A file joins by saying what it is:
//   export const part = { kind: 'feature', order: 140 };
// kinds: place (has a title, for the loading bar), feature, dress. Lower order loads first. --check only looks whether the list is up to date.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'espree';
const game = fileURLToPath(new URL('../game/', import.meta.url)),
  out = path.join(game, 'index.js'),
  all = {};
export const literal = (n) => {
  if (n.type === 'Literal') return n.value;
  if (n.type === 'UnaryExpression' && n.operator === '-') return -literal(n.argument);
  if (n.type === 'ArrayExpression') return n.elements.map(literal);
  if (n.type === 'ObjectExpression') return Object.fromEntries(n.properties.map((p) => [p.key.name ?? p.key.value, literal(p.value)]));
  throw new Error('only plain values are allowed in "part", found ' + n.type);
};
for (const f of fs.readdirSync(game, { recursive: true }).sort()) {
  const file = f.split(path.sep).join('/');
  if (!/\.js$/.test(file) || /three\.|^index\.js$/.test(file)) continue;
  const src = fs.readFileSync(path.join(game, file), 'utf8');
  if (!/^export const part = /m.test(src)) continue;
  const d = parse(src, { ecmaVersion: 'latest', sourceType: 'module' }).body.find(
    (n) => n.type === 'ExportNamedDeclaration' && n.declaration?.declarations?.[0].id.name === 'part',
  );
  const { kind, ...rest } = literal(d.declaration.declarations[0].init);
  if (!['place', 'feature', 'dress'].includes(kind) || !(rest.order >= 0))
    throw new Error(`${file}: part needs a kind (place, feature or dress) and an order`);
  (all[kind] ??= []).push({ id: path.basename(file, '.js').replace(/^(feat|dress)_/, ''), file, ...rest });
}
let text =
  '// Written by tools/index.mjs from the "part" in each file. Do not edit: run it again. In a merge conflict take either side and run it again.\n';
for (const k of Object.keys(all).sort()) {
  const L = all[k].sort((a, b) => a.order - b.order || (a.id < b.id ? -1 : 1)),
    twice = L.find((p, i) => L.findIndex((q) => q.id === p.id) !== i);
  if (twice) throw new Error(`two parts are called ${twice.id}`);
  text += `export const ${k.toUpperCase()} = [\n${L.map((p) => '  ' + JSON.stringify(p) + ',\n').join('')}];\n`;
}
// what the first picture needs is asked for at once: main.js, the hands, the features hub, the places that come first, and all they import
const seen = new Set(),
  walk = (f) => {
    if (seen.has(f)) return;
    seen.add(f);
    for (const m of fs
      .readFileSync(path.join(game, f), 'utf8')
      .matchAll(/^(?:import|export|\}) .*from '(\.[^']+)';|^import '(\.[^']+)';/gm))
      walk(path.posix.join(path.posix.dirname(f), m[1] ?? m[2]));
  };
[
  'main.js',
  'engine/hands.js',
  'body/next_move.js',
  'features/feat.js',
  ...all.place.filter((p) => p.first).map((p) => p.file),
  ...all.feature.filter((p) => !p.file.startsWith('far/')).map((p) => p.file),
].forEach(walk);
const html = path.join(game, 'index.html'),
  page = fs.readFileSync(html, 'utf8'),
  links = [...seen].map((f) => `<link rel="modulepreload" href="${f}">`).join(''),
  page2 = page.replace(/(<link rel="modulepreload" href="[^"]*">)+/, links);
if (process.argv.includes('--list')) {
  const had = [...page.matchAll(/modulepreload" href="([^"]+)"/g)].map((m) => m[1]);
  console.log('more:', [...seen].filter((f) => !had.includes(f)).join(' '), '\nless:', had.filter((f) => !seen.has(f)).join(' '));
  process.exit();
}
for (const m of page2.matchAll(/(?:href|src)="([^":#]+)"/g))
  if (!fs.existsSync(path.join(game, m[1]))) throw new Error(`index.html asks for ${m[1]}, which does not exist`);
const was = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : '';
if (was === text && page === page2) console.log('game/index.js is up to date');
else if (process.argv.includes('--check')) {
  console.error('the list (game/index.js, or the files asked for first in index.html) is old: run node tools/index.mjs');
  process.exit(1);
} else {
  fs.writeFileSync(out, text);
  fs.writeFileSync(html, page2);
  console.log('game/index.js written');
}
