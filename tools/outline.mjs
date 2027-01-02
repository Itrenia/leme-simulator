#!/usr/bin/env node
// What is where in a file, so that only the right lines need reading.
//   node tools/outline.mjs engine/hands.js        functions, sections and lists with their lines
//   node tools/outline.mjs engine/hands.js 30     also the smaller ones (from 30 lines; the default fits the file)
//   node tools/outline.mjs --find "chicken rice"  where a text, a name or a spot is, with the function around it
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse } from 'espree';
const game = fileURLToPath(new URL('../game/', import.meta.url)),
  files = fs
    .readdirSync(game, { recursive: true })
    .filter((f) => f.endsWith('.js') && !/three\./.test(f))
    .sort(),
  [a, b] = process.argv.slice(2);
let src;
const fn = (n) => (/Function/.test(n.type) ? '()' : '');
const label = (n, up) =>
  n.type === 'FunctionDeclaration'
    ? `${n.id?.name ?? 'default'}()`
    : up?.type === 'VariableDeclarator' && up.id.name
      ? up.id.name + fn(n)
      : up?.type === 'AssignmentExpression'
        ? src.slice(...up.left.range).slice(0, 50) + fn(n)
        : up?.type === 'Property'
          ? (up.key.name ?? up.key.value) + fn(n)
          : null;
function tree(f) {
  src = fs.readFileSync(game + f, 'utf8');
  const ast = parse(src, { ecmaVersion: 'latest', sourceType: 'module', loc: true, range: true, comment: true }),
    out = [];
  const walk = (n, up, depth) => {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) return n.forEach((q) => walk(q, up, depth));
    let d = depth;
    if (/Function|^ObjectExpression$|^ArrayExpression$|^ClassBody$/.test(n.type)) {
      let t = label(n, up);
      if (!t && up?.type === 'CallExpression') {
        const s = src.slice(...up.callee.range);
        if (s.length < 30) {
          const x = src.slice(...n.range).match(/(?:text|name|id|t): ['"`]([^'"`]{1,40})/);
          t = s + '(' + (x ? `'${x[1]}'` : '') + ')';
        }
      }
      if (t) {
        out.push({ t, a: n.loc.start.line, z: n.loc.end.line, d });
        d++;
      }
    }
    for (const k in n) if (!['loc', 'range', 'comments', 'tokens'].includes(k) && n[k] && typeof n[k] === 'object') walk(n[k], n, d);
  };
  walk(ast.body, null, 0);
  for (const c of ast.comments)
    if (/^\s*-{3,}/.test(c.value))
      out.push({ t: '## ' + c.value.replace(/^\s*-+\s*/, '').slice(0, 110), a: c.loc.start.line, z: c.loc.start.line, d: 0, s: 1 });
  return out.sort((p, q) => p.a - q.a || q.z - p.z);
}
if (!a) console.log('node tools/outline.mjs FILE, or --find TEXT');
else if (a === '--find') {
  const re = new RegExp(b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  let n = 0;
  for (const f of files) {
    const L = fs.readFileSync(game + f, 'utf8').split('\n'),
      at = L.map((l, i) => (re.test(l) ? i + 1 : 0)).filter(Boolean);
    if (!at.length) continue;
    const T = tree(f);
    for (const l of at)
      if (n++ < 40) {
        const q = T.filter((t) => t.a <= l && t.z >= l && !t.s)
          .slice(-3)
          .map((t) => `${t.t} ${t.a}-${t.z}`);
        console.log(`game/${f}:${l}  ${L[l - 1].trim().slice(0, 110)}${q.length ? '\n      in ' + q.join(' > ') : ''}`);
      }
  }
  console.log(n ? (n > 40 ? `(${n} in all, 40 shown)` : '') : 'nowhere');
} else {
  const f =
    files.find((q) => q === a.replace(/^.*game\//, '')) ??
    files.find((q) => q.endsWith('/' + a) || q.endsWith('/' + a + '.js')) ??
    files.find((q) => q.includes(a));
  if (!f) {
    console.log('no such file');
    process.exit(1);
  }
  const T = tree(f),
    lines = src.split('\n').length,
    min = +b || Math.max(6, Math.round(lines / 90));
  console.log(
    `game/${f}, ${lines} lines\n${src
      .split('\n')
      .filter((l) => l.startsWith('//'))
      .slice(0, 2)
      .join('\n')
      .slice(0, 500)}`,
  );
  for (const t of T)
    if (t.s || (t.z - t.a >= min && t.d < 4)) console.log(`${String(t.a).padStart(5)}-${String(t.z).padEnd(5)} ${'  '.repeat(t.d)}${t.t}`);
}
