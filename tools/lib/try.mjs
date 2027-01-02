// One start of the game for check.mjs: node try.mjs PLACES HOW TIER. Fails on any error the game reports, and on falling through the world.
import { boot } from './boot.mjs';
import { realNow } from './clock.mjs';
import { player, tour, monkey } from './play.mjs';
const [only, how, tier] = process.argv.slice(2),
  t0 = realNow();
const store =
  how === 'far'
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
globalThis.__skip = true; // no drawing: the card is a stand-in
const G = await boot({ query: `?tier=${tier}` + (only === 'all' ? '' : `&only=${only}`), store }),
  out = [...G.errors];
if (G.broken.length) out.push('broken: ' + G.broken);
G.begin();
const p = player(G, { dice: 1 });
await p.step(0.5);
if (how === 'whole') {
  await tour(p, { every: 5, from: 0 });
  await monkey(p, 20);
} else if (how === 'spots') await tour(p, { every: 1, from: 0 });
else await monkey(p, how === 'far' ? 30 : 15);
out.push(...G.errors.slice(out.length), ...p.problems);
console.log(
  [...new Set(out)].join('\n') ||
    `  started ${only} (${tier}), ${p.log.length} steps played, no errors (${((realNow() - t0) / 1000).toFixed(1)} s)`,
);
process.exit(out.length ? 1 : 0);
