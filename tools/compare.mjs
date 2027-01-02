#!/usr/bin/env node
// Does the game still do exactly the same? node tools/compare.mjs [COMMIT or folder, default origin/main]
// Builds the whole world and plays by itself in the old and in the new version, and shows every difference. For refactors. About half a minute the first time.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { diff, words } from './lib/print.mjs';
const root = fileURLToPath(new URL('..', import.meta.url)),
  ref = process.argv[2] ?? 'origin/main',
  quick = process.argv.includes('--quick');
const cache = path.join(os.tmpdir(), 'leme-compare-' + os.userInfo().uid);
const JOBS = [
  ['world', 1, 'medium'],
  ['world', 1, 'low'],
  ['world', 1, 'high'],
  ['farworld', 1, 'medium'],
  ['farworld', 1, 'low'],
  ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => ['tour', n, 'medium']),
  ...[1, 2, 3, 4].map((n) => ['people', n, 'medium']),
  ['week', 1, 'medium'],
  ['week', 2, 'low'],
  ...[1, 2, 3, 4].map((n) => ['monkey', n, n % 2 ? 'medium' : 'low']),
  ['farmonkey', 5, 'medium'],
  ['farmonkey', 6, 'low'],
].filter((j) => !quick || j[0] === 'world');
const toolsKey = execFileSync('sh', ['-c', 'cat lib/*.mjs | sha1sum | cut -c1-10'], { cwd: root + 'tools', encoding: 'utf8' }).trim();
function old() {
  if (fs.existsSync(path.join(ref, 'main.js'))) return [path.resolve(ref), null];
  const id = execFileSync('git', ['rev-parse', '--short=12', ref], { cwd: root, encoding: 'utf8' }).trim(),
    dir = path.join(cache, id);
  if (!fs.existsSync(dir + '/game')) {
    fs.mkdirSync(dir, { recursive: true });
    execFileSync('sh', ['-c', `git archive ${id} game | tar x -C "${dir}"`], { cwd: root });
  }
  return [dir + '/game', path.join(dir, 'rec-' + toolsKey)];
}
const all = [];
const go = (game, out) => {
  fs.mkdirSync(out, { recursive: true });
  for (const j of JOBS) {
    const f = path.join(out, j.join('-') + '.json');
    if (!fs.existsSync(f)) all.push([game, f, j]);
  }
};
const [oldGame, kept] = old(),
  A = kept ?? path.join(cache, 'old-' + process.pid),
  B = path.join(cache, 'new-' + process.pid);
go(oldGame, A);
go(root + 'game', B);
const LONG = ['people', 'week', 'monkey', 'farmonkey'];
all.sort((a, b) => LONG.includes(b[2][0]) - LONG.includes(a[2][0]));
const t0 = Date.now(),
  lanes = Math.max(2, Math.min(14, Math.floor(os.cpus().length * 0.6), Math.floor(os.freemem() / 1.5e9)));
await Promise.all(
  Array.from({ length: lanes }, async () => {
    for (let q; (q = all.shift());) {
      const [game, f, j] = q;
      await new Promise((r) => {
        const c = spawn(process.execPath, [root + 'tools/lib/record.mjs', f, ...j.map(String)], {
          env: { ...process.env, GAME: game },
          stdio: ['ignore', 'ignore', 'pipe'],
        });
        let err = '';
        c.stderr.on('data', (d) => (err += d));
        const k = setTimeout(() => c.kill(), 90000);
        c.on('exit', (code) => {
          clearTimeout(k);
          if (code || !fs.existsSync(f)) fs.writeFileSync(f, JSON.stringify({ crash: err.slice(0, 1500) || 'took too long' }));
          r();
        });
      });
    }
  }),
);
let bad = 0;
const W = diff(await words(oldGame), await words(root + 'game'), 20);
if (W.length) console.log('TEXT ' + W.join('\n  '));
for (const j of JOBS) {
  const n = j.join('-') + '.json',
    a = JSON.parse(fs.readFileSync(path.join(A, n))),
    b = JSON.parse(fs.readFileSync(path.join(B, n))),
    out = [];
  if (b.crash) out.push('CRASH ' + b.crash);
  if (a.crash) out.push('(old version crashed: ' + a.crash.slice(0, 300) + ')');
  if (a.world && b.world) out.push(...diff(a.world, b.world));
  if (a.log && b.log) {
    const i = a.log.findIndex((l, k) => l !== b.log[k]);
    if (i >= 0 || a.log.length !== b.log.length) {
      const k = i < 0 ? a.log.length : i;
      out.push(
        `play differs from line ${k} of ${a.log.length}:`,
        ...a.log.slice(Math.max(0, k - 2), k).map((l) => '    ' + l),
        '  - ' + a.log[k],
        '  + ' + b.log[k],
      );
    }
  }
  for (const k of ['errors', 'problems'])
    for (const e of b[k] ?? []) if (!(a[k] ?? []).includes(e)) out.push(`new ${k.slice(0, -1)}: ${e}`);
  if (out.length) {
    bad++;
    console.log('DIFFERENT', n.slice(0, -5) + '\n  ' + out.join('\n  '));
  }
}
console.log(
  bad ? `${bad} of ${JOBS.length} recordings differ` : `Same. ${JOBS.length} recordings, every line equal`,
  `(${((Date.now() - t0) / 1000).toFixed(0)} s)`,
);
if (process.argv.includes('--old'))
  for (const j of JOBS) {
    const a = JSON.parse(fs.readFileSync(path.join(A, j.join('-') + '.json')));
    if (a.errors?.length || a.problems?.length || a.crash) console.log(j.join('-'), a.crash ?? '', a.problems, a.errors);
  }
fs.rmSync(B, { recursive: true, force: true });
if (!kept) fs.rmSync(A, { recursive: true, force: true });
process.exit(bad ? 1 : 0);
