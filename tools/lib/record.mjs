// One recording: node record.mjs OUT KIND [SEED] [TIER]. compare.mjs starts many of these.
import fs from 'node:fs';
import { boot } from './boot.mjs';
import { world } from './print.mjs';
import { player, tour, monkey } from './play.mjs';
const [out, kind, seed = '1', tier = 'medium'] = process.argv.slice(2),
  n = +seed;
const at = kind.startsWith('far')
  ? {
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
    }
  : undefined;
const G = await boot({ query: '?tier=' + tier, dice: n, store: at });
const res = { errors: G.errors, problems: [], times: G.times };
globalThis.__skip = true;
if (kind === 'world' || kind === 'farworld') res.world = await world(G);
else {
  G.begin();
  const p = player(G, { dice: n });
  await p.step(0.5);
  if (kind === 'tour') await tour(p, { every: 8, from: n - 1 });
  else if (kind === 'week') {
    // five days: every task of the day, then bed
    for (let d = 0; d < 6; d++) {
      for (const k of ['kopi', 'lecture', 'laser', 'build', 'lunch', 'print', 'book', 'boba', 'nap', 'crit', 'sleep']) {
        const q = G.ctx.places[k];
        if (!q) continue;
        G.S.energy = 90;
        G.S.cash += 20;
        G.S.min = k === 'sleep' ? 1350 : 620;
        G.go(q.x, q.y, q.z, 0);
        await p.step(0.4);
        p.mark('week ' + k);
        G.act2(k);
        await p.step(0.5);
        if (!(await p.answer(90))) break;
        p.mark('did ' + k);
      }
    }
  } else if (kind === 'people') {
    const all = G.folk.filter((f) => f.x < 900 && f.y > -5);
    for (let i = n - 1; i < all.length; i += 24) {
      const f = all[i];
      G.S.min = 60 * Math.max(8, Math.min(20, f.o.hours[0] + 1));
      G.S.energy = 90;
      G.go(f.x + Math.sin(f.h) * 0.9, f.y, f.z + Math.cos(f.h) * 0.9, f.h + Math.PI);
      await p.step(0.8);
      if (!(await p.act('person ' + (f.o.name ?? i)))) break;
    }
  } else await monkey(p, 90);
  res.log = p.log;
  res.problems = p.problems;
}
res.errors = res.errors.map((e) =>
  e
    .replace(/file:\/\/\S*\/game\/(\S*\/)?/g, '')
    .replace(/:\d+:\d+/g, '')
    .slice(0, 400),
);
fs.writeFileSync(out, JSON.stringify(res));
process.exit(0);
