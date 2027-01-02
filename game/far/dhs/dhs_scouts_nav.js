// Finding the way on the ground of the school: a grid that is looked at only where somebody walks, and A* over it.
import { L as local, SITE, DRIVE, inn } from './dhs_plan.js';
const away = (u, v, P, ring) => {
  let m = 1e9;
  for (let i = ring ? 0 : 1, j = ring ? P.length - 1 : 0; i < P.length; j = i++) {
    const [a, b] = P[j],
      x = P[i][0] - a,
      y = P[i][1] - b,
      t = Math.min(1, Math.max(0, ((u - a) * x + (v - b) * y) / (x * x + y * y || 1)));
    m = Math.min(m, Math.hypot(u - a - x * t, v - b - y * t));
  }
  return m;
};
/** Inside the school's fence, a step away from it. The gate stands open, so the fence alone does not keep anybody in. */
export const home = (x, z, r = 0.7) => {
  const [u, v] = local(x, z);
  return inn(SITE, u, v) && away(u, v, SITE, true) > r;
};
/** On one of the drives: to be crossed, never to stand on. */
export const road = (x, z, m = 0) => {
  const [u, v] = local(x, z);
  return away(u, v, DRIVE.gate) < 5.2 + m || ['loop', 'west', 'east'].some((k) => away(u, v, DRIVE[k]) < 3.9 + m);
};
const C = 0.5,
  KEEP = 40000,
  S2 = Math.SQRT2;
export function createNav(ctx) {
  const cells = new Map(),
    key = (i, j) => (i + 8192) * 32768 + (j + 8192),
    id = (v) => Math.round(v / C);
  /** On top of furniture: a surface whose own solid box ends right under it. */
  const top = (x, z, h) => {
    if (h < 0.25) return false;
    const o = { x, z };
    ctx.pushOut(o, h - 0.32, 0.03);
    return Math.abs(o.x - x) + Math.abs(o.z - z) > 1e-6;
  };
  const free = (x, z, r = 0.27) => {
    if (!home(x, z)) return false;
    const h = ctx.heightAt(x, z, 0.35);
    if (h > 0.95 || top(x, z, h)) return false;
    const o = { x, z };
    ctx.pushOut(o, h, r);
    return Math.abs(o.x - x) + Math.abs(o.z - z) < 0.02;
  };
  const cell = (i, j) => {
    const k = key(i, j),
      c = cells.get(k),
      now = performance.now();
    if (c !== undefined && Math.abs(c) > now) return c > 0;
    const v = free(i * C, j * C);
    cells.set(k, (v ? 1 : -1) * (now + KEEP));
    return v;
  };
  const ok = (x, z) => cell(id(x), id(z)),
    near = (x, z) => {
      const i = id(x),
        j = id(z);
      if (cell(i, j)) return [i, j];
      for (let r = 1; r < 5; r++)
        for (let a = -r; a <= r; a++)
          for (let b = -r; b <= r; b++) if (Math.max(Math.abs(a), Math.abs(b)) === r && cell(i + a, j + b)) return [i + a, j + b];
      return null;
    };
  const line = (ax, az, bx, bz) => {
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.3);
    for (let i = 1; i < n; i++) if (!free(ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n, 0.24)) return false;
    return true;
  };
  function path(ax, az, bx, bz) {
    const s = near(ax, az),
      e = near(bx, bz);
    if (!s || !e) return null;
    const G = new Map(),
      from = new Map(),
      H = [],
      put = (f, i, j, k) => {
        let n = H.length;
        H.push([f, i, j, k]);
        while (n) {
          const p = (n - 1) >> 1;
          if (H[p][0] <= H[n][0]) break;
          [H[p], H[n]] = [H[n], H[p]];
          n = p;
        }
      },
      take = () => {
        const t = H[0],
          l = H.pop();
        if (H.length) {
          H[0] = l;
          let n = 0;
          for (;;) {
            let c = n * 2 + 1;
            if (c >= H.length) break;
            if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++;
            if (H[c][0] >= H[n][0]) break;
            [H[c], H[n]] = [H[n], H[c]];
            n = c;
          }
        }
        return t;
      };
    const est = (i, j) => {
        const a = Math.abs(i - e[0]),
          b = Math.abs(j - e[1]);
        return (Math.max(a, b) + (S2 - 1) * Math.min(a, b)) * 1.15;
      },
      s0 = key(...s),
      goal = key(...e);
    G.set(s0, 0);
    put(est(...s), s[0], s[1], s0);
    let n = 0,
      found = false;
    const shut = new Set();
    while (H.length && n++ < 12000) {
      const [, i, j, k] = take();
      if (k === goal) {
        found = true;
        break;
      }
      if (shut.has(k)) continue;
      shut.add(k);
      const g = G.get(k);
      for (let a = -1; a < 2; a++)
        for (let b = -1; b < 2; b++) {
          if (!a && !b) continue;
          const x = i + a,
            y = j + b,
            q = key(x, y);
          if (shut.has(q) || !cell(x, y) || (a && b && (!cell(x, j) || !cell(i, y)))) continue;
          const c = g + (a && b ? S2 : 1);
          if (c < (G.get(q) ?? 1e9)) {
            G.set(q, c);
            from.set(q, [k, i, j]);
            put(c + est(x, y), x, y, q);
          }
        }
    }
    if (!found) return null;
    const P = [[bx, bz]];
    let k = goal,
      c = e;
    while (k !== s0) {
      P.push([c[0] * C, c[1] * C]);
      const f = from.get(k);
      k = f[0];
      c = [f[1], f[2]];
    }
    P.push([ax, az]);
    P.reverse();
    const out = [];
    let i = 0;
    while (i < P.length - 1) {
      let j = Math.min(P.length - 1, i + 24);
      while (j > i + 1 && !line(...P[i], ...P[j])) j = j - i > 6 ? j - 3 : j - 1;
      out.push(P[j]);
      i = j;
    }
    return out;
  }
  return { ok, free, line, path, top };
}
