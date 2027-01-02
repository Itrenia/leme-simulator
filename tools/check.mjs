#!/usr/bin/env node
// Is what I just changed all right? A few seconds, no browser.
//   node tools/check.mjs            what git says has changed
//   node tools/check.mjs studio     one place, feature or file, by name
//   node tools/check.mjs --all      everything, as on GitHub
// Reads the files, looks for names that do not exist, starts the game with only the places it needs, walks to what changed and presses E there.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { PLACE } from '../game/index.js';
const t0 = performance.now(),
  root = fileURLToPath(new URL('..', import.meta.url)),
  args = process.argv.slice(2),
  all = args.includes('--all'),
  names = args.filter((a) => !a.startsWith('-'));
const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean);
const every = fs.readdirSync(root + 'game', { recursive: true }).filter((f) => f.endsWith('.js') && !/three\./.test(f));
let files = all
  ? every
  : names.length
    ? every.filter((f) => names.some((n) => f.includes(n)))
    : [
        ...new Set([
          ...git('diff', '--name-only', 'HEAD', '--relative=game'),
          ...git('ls-files', '-o', '--exclude-standard', 'game').map((f) => f.replace(/^game\//, '')),
        ]),
      ].filter((f) => every.includes(f));
if (!files.length) {
  console.log(names.length ? `no file is called ${names}` : 'nothing in game/ has changed. Name a place or file, or use --all');
  process.exit(names.length ? 1 : 0);
}
const fails = [],
  run = (cmd, a, o = {}) =>
    new Promise((r) => {
      const c = spawn(cmd, a, { cwd: root, ...o, env: { ...process.env, ...o.env } });
      let s = '';
      c.stdout.on('data', (d) => (s += d));
      c.stderr.on('data', (d) => (s += d));
      c.on('exit', (code) => r([code, s]));
    });
// which places have to be there: those that (through imports) contain a changed file. The far ones and the features need their own start.
const src = Object.fromEntries(every.map((f) => [f, fs.readFileSync(root + 'game/' + f, 'utf8')])),
  deps = {};
for (const f of every)
  deps[f] = [...src[f].matchAll(/(?:from|import)\s*\(?\s*'(\.[^']+)'/g)].map((m) => path.posix.join(path.posix.dirname(f), m[1]));
const reach = (f, s = new Set()) => {
  if (s.has(f)) return s;
  s.add(f);
  for (const d of deps[f] ?? []) reach(d, s);
  return s;
};
const core = reach('main.js'),
  hit = PLACE.filter((p) => {
    const R = reach(p.file);
    return files.some(
      (f) => R.has(f) || (f.startsWith('places/dress/') && p.id === 'dress') || (f.startsWith('far/dhs/') && p.id === 'dhs'),
    );
  }).map((p) => p.id);
const wide = files.some((f) => core.has(f) || f.startsWith('engine/')),
  features = files.some((f) => f.startsWith('features/') || f.startsWith('far/ubi'));
const starts = all
  ? [
      ['all', 'whole'],
      ['all', 'far'],
      ['all', 'whole', 'low'],
    ]
  : wide
    ? [['all', 'whole']]
    : [
        ...(hit.length ? [[hit.join(','), hit.includes('dhs') ? 'far' : 'spots']] : []),
        ...(features || !hit.length ? [['ground,centre', 'features']] : []),
      ];
const jobs = [
  run(process.execPath, [
    'tools/node_modules/eslint/bin/eslint.js',
    '-c',
    'tools/eslint.config.js',
    '--quiet',
    ...files.map((f) => 'game/' + f),
  ]).then(([c, s]) => c && fails.push('names and mistakes:\n' + s.trim())),
  run(process.execPath, ['tools/names.mjs', '--check']).then(([c, s]) => c && fails.push('shared names (docs/NAMES.md):\n' + s.trim())),
  run(process.execPath, ['tools/index.mjs', '--check']).then(([c, s]) => c && fails.push(s.trim())),
  run(process.execPath, ['tools/node_modules/prettier/bin/prettier.cjs', '--check', ...files.map((f) => 'game/' + f)]).then(
    ([c, s]) =>
      c &&
      (args.includes('--all')
        ? fails.push('not formatted, run npm run format in tools:\n' + s.trim())
        : run(process.execPath, ['tools/node_modules/prettier/bin/prettier.cjs', '--write', ...files.map((f) => 'game/' + f)])),
  ),
  ...starts.map(([only, how, tier = 'medium']) =>
    run(process.execPath, ['tools/lib/try.mjs', only, how, tier, files.join(',')]).then(([c, s]) => {
      c ? fails.push(s.trim()) : console.log(s.trim());
    }),
  ),
];
await Promise.all(jobs);
console.log(
  fails.length ? '\nNOT OK\n' + fails.join('\n\n') : `OK: ${files.length > 6 ? files.length + ' files' : files.join(', ')}`,
  `(${((performance.now() - t0) / 1000).toFixed(1)} s)`,
);
process.exit(fails.length ? 1 : 0);
