// Time that only moves when told to. Waits cost nothing and two runs come out the same.
const real = { setTimeout: globalThis.setTimeout, setImmediate: globalThis.setImmediate, now: performance.now.bind(performance) };
export const realNow = real.now;
let now = 1000,
  n = 0;
const jobs = new Map();
const START = Date.UTC(2027, 0, 2, 4);
export function install() {
  const add = (f, ms, args, every) => {
    jobs.set(++n, { at: now + Math.max(every ? 1 : 0, +ms || 0), f, args, every: every ? Math.max(1, +ms || 1) : 0, n });
    return n;
  };
  globalThis.setTimeout = (f, ms, ...a) => add(f, ms, a, false);
  globalThis.setInterval = (f, ms, ...a) => add(f, ms, a, true);
  globalThis.clearTimeout = globalThis.clearInterval = (k) => void jobs.delete(k);
  globalThis.requestAnimationFrame = (f) => add(() => f(now), 16, [], false);
  globalThis.cancelAnimationFrame = globalThis.clearTimeout;
  performance.now = () => now;
  Date.now = () => START + Math.floor(now);
}
/** Lets promises and file reads get on with it, without moving the clock. */
export const settle = async (k = 2) => {
  for (let i = 0; i < k; i++) await new Promise((r) => real.setImmediate(r));
};
const next = () => {
  let best = null;
  for (const j of jobs.values()) if (!best || j.at < best.at || (j.at === best.at && j.n < best.n)) best = j;
  return best;
};
function run(j) {
  now = Math.max(now, j.at);
  if (j.every) j.at = now + j.every;
  else jobs.delete(j.n);
  j.f(...j.args);
}
export async function advance(ms) {
  const end = now + ms;
  for (let j; (j = next()) && j.at <= end;) {
    run(j);
    await settle(1);
  }
  now = end;
  await settle(2);
}
/** Moves the clock on by itself until p is there. */
export async function until(p, { quiet = 6 } = {}) {
  let done = false,
    out,
    bad;
  p.then(
    (v) => ((done = true), (out = v)),
    (e) => ((done = true), (bad = e)),
  );
  const t0 = real.now();
  while (!done) {
    await settle(quiet);
    if (done) break;
    const j = next();
    if (j) run(j);
    else await new Promise((r) => real.setTimeout(r, 1));
    if (real.now() - t0 > 60000) throw new Error('waited a minute for something that never came');
  }
  if (bad) throw bad;
  return out;
}
export const clock = {
  get now() {
    return now;
  },
};
