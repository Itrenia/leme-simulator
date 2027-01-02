#!/usr/bin/env node
// Writes docs/NAMES.md: every shared name on ctx, G, api and env, where it is made and who uses it. check.mjs says it when code uses one that nobody makes.
//   node tools/names.mjs          write the list
//   node tools/names.mjs --check  only look for names that do not exist
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse } from 'espree';
const root = fileURLToPath(new URL('..', import.meta.url)),
  files = fs
    .readdirSync(root + 'game', { recursive: true })
    .filter((f) => f.endsWith('.js') && !/three\./.test(f))
    .sort();
const OWNERS = { ctx: 'ctx', G: 'G', env: 'env', api: 'api' },
  made = { ctx: {}, G: {}, env: {}, api: {} },
  used = { ctx: {}, G: {}, env: {}, api: {} };
// objects that are the shared ones, where they are written down: file, the variable or function they come from
const HOMES = [
  ['engine/core.js', 'ctx', 'ctx'],
  ['engine/hands.js', 'H2', 'ctx'],
  ['features/feat.js', 'G', 'G'],
];
const add = (t, o, k, f, line) => ((t[o][k] ??= []).some((q) => q[0] === f) ? 0 : (t[o][k] ??= []).push([f, line]));
// offers that nobody has taken up so far; the code asks with ?. or ??
const OFFERS = ['heard', 'hold', 'bikeSlots', 'P', 'shades', 'hud'];
let here = '';
const mine = (o) => o === 'ctx' || o === 'api' || (/^features\/|feat_ubi/.test(here) && !/rules/.test(here));
const nameOf = (n) => {
  const o = nameOf0(n);
  return o && mine(o) ? o : null;
};
const nameOf0 = (n) =>
  n?.type === 'Identifier' && OWNERS[n.name]
    ? n.name
    : n?.type === 'MemberExpression' && !n.computed && n.property.name === 'env'
      ? 'env'
      : n?.type === 'MemberExpression' && n.property.name === 'ctx'
        ? 'ctx'
        : null;
const keys = (n, f, o) => {
  for (const p of n.properties ?? []) if (p.key) add(made, o, p.key.name ?? p.key.value, f, p.loc.start.line);
};
for (const f of files) {
  here = f;
  const walk = (n, up) => {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) return n.forEach((q) => walk(q, up));
    if (n.type === 'MemberExpression' && !n.computed) {
      const o = nameOf(n.object);
      if (o) add(up?.type === 'AssignmentExpression' && up.left === n ? made : used, o, n.property.name, f, n.loc.start.line);
      if (o && up?.type === 'AssignmentExpression' && up.left === n && up.operator !== '=')
        add(used, o, n.property.name, f, n.loc.start.line);
    }
    if (n.type === 'VariableDeclarator') {
      if (n.init?.type === 'ObjectExpression' && n.id.type === 'Identifier' && OWNERS[n.id.name]) keys(n.init, f, n.id.name);
      const o = nameOf(n.init);
      if (o && n.id.type === 'ObjectPattern')
        for (const p of n.id.properties) if (p.key && p.value.type !== 'AssignmentPattern') add(used, o, p.key.name, f, p.loc.start.line);
    }
    if (n.type === 'CallExpression' && n.callee.property?.name === 'assign' && nameOf(n.arguments[0]))
      for (const a of n.arguments.slice(1)) if (a.type === 'ObjectExpression') keys(a, f, nameOf(n.arguments[0]));
    for (const k in n) if (k !== 'loc' && k !== 'range' && n[k] && typeof n[k] === 'object') walk(n[k], n);
  };
  walk(parse(fs.readFileSync(root + 'game/' + f, 'utf8'), { ecmaVersion: 'latest', sourceType: 'module', loc: true }).body, null);
}
const live = JSON.parse(fs.existsSync(root + 'tools/names.json') ? fs.readFileSync(root + 'tools/names.json', 'utf8') : '{}');
if (process.argv.includes('--check')) {
  let bad = 0;
  for (const o of ['ctx', 'G', 'env', 'api'])
    for (const k in used[o])
      if (!OFFERS.includes(k) && !made[o][k] && !live[o]?.includes(k))
        for (const [f, l] of used[o][k]) {
          bad++;
          console.log(`game/${f}:${l}  ${o}.${k} does not exist`);
        }
  process.exit(bad ? 1 : 0);
}
const { boot } = await import('./lib/boot.mjs');
const G = await boot({
  query: '?tier=medium',
  store: {
    'leme-sutd-1': JSON.stringify({
      best: { model: 0.5, laser: 0.4, panels: 0, notes: 0.3, site: 0 },
      day: 1,
      week: 2,
      min: 700,
      cash: 80,
      at: [1990, 0.03, 60, 0],
      grades: ['B'],
      cats: 3,
    }),
  },
});
const now = {
  ctx: Object.keys(G.ctx),
  G: Object.keys(G.feat?.G ?? G.G ?? {}),
  env: Object.keys((G.feat?.G ?? G.G)?.env ?? {}),
  api: Object.keys(G.api ?? {}),
};
for (const o in now) now[o] = now[o].sort();
fs.writeFileSync(root + 'tools/names.json', JSON.stringify(now, null, 1) + '\n');
console.log(
  Object.entries(now)
    .map(([k, v]) => `${k} ${v.length}`)
    .join(', '),
);
fs.mkdirSync(root + 'docs', { recursive: true });
let md = '# Shared names\nWritten by `node tools/names.mjs`. Where each name is made, and how many files use it.\n';
for (const o of ['ctx', 'api', 'G', 'env']) {
  md += `\n## ${o}\n`;
  for (const k of [...new Set([...now[o], ...Object.keys(made[o])])].sort())
    md += `- \`${k}\`: ${
      (made[o][k] ?? [])
        .map(([f, l]) => `${f}:${l}`)
        .slice(0, 3)
        .join(', ') || 'see the home file'
    }${used[o][k] ? `, used in ${used[o][k].length}` : ''}\n`;
}
fs.writeFileSync(root + 'docs/NAMES.md', md);
process.exit(0);
