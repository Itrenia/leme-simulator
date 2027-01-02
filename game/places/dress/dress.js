// The small things that make the campus look lived in. Each part is one file, dress_<name>.js, built after the buildings and before the people who walk.
import { DRESS } from '../../index.js';
import { Build, painted, LOW } from '../../engine/kit.js';
export const part = { kind: 'place', order: 150, title: 'the small things outside', weight: 2 };
const line = (p, x, z) => {
  let best = 1e9;
  for (let i = 1; i < p.length; i++) {
    const [a, b] = p[i - 1],
      [c, d] = p[i],
      l = (c - a) ** 2 + (d - b) ** 2 || 1,
      t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / l));
    best = Math.min(best, Math.hypot(x - a - t * (c - a), z - b - t * (d - b)));
  }
  return best;
};
export default async function (ctx, { T, PLAN }) {
  const mat = painted({}, 1),
    shells = [PLAN.B1, PLAN.B2, PLAN.B3, PLAN.B5, PLAN.SRC, PLAN.CC, ...Object.values(PLAN.HOSTEL)].map((q) => q.outer).filter(Boolean),
    DO = PLAN.DROPOFF;
  /** Is there room for something of radius r on the ground at x, z? Says no on roads, main walks, in buildings, on solid things and on spots. ok: ['road', 'walk', 'building'] lets some of them pass. */
  const free = (x, z, r = 0.5, { ok = [], y = 0 } = {}) => {
    if (y < 1) {
      if (!ok.includes('road')) {
        for (const q of PLAN.ROADS) if (line(q.p, x, z) < q.w / 2 + r + 0.3) return false;
        if (Math.abs(x - DO.c[0]) < DO.r + r && Math.abs(z - DO.c[1]) < DO.len / 2 + r) return false;
      }
      if (!ok.includes('walk')) for (const q of PLAN.WALKS) if (line(q.p, x, z) < q.w / 2 + r) return false;
      if (!ok.includes('building')) for (const q of shells) if (PLAN.inside(q, x, z) || line([...q, q[0]], x, z) < r + 0.2) return false;
    }
    for (const s of ctx.solids)
      if (
        s.y0 < y + 2 &&
        s.y1 > y + 0.05 &&
        x > s.b[0] - r &&
        x < s.b[1] + r &&
        z > s.b[2] - r &&
        z < s.b[3] + r &&
        (PLAN.inside(s.poly, x, z) || line([...s.poly, s.poly[0]], x, z) < r)
      )
        return false;
    for (const s of ctx.spots) if (Math.abs(s.at[1] - y) < 2 && Math.hypot(s.at[0] - x, s.at[2] - z) < r + 0.8) return false;
    for (const l of ctx.lifts) for (const q of l.stops) if (Math.abs(q.y - y) < 2 && Math.hypot(q.x - x, q.z - z) < r + 1.6) return false;
    for (const q of Object.values(ctx.places)) if (Math.abs(q.y - y) < 2 && Math.hypot(q.x - x, q.z - z) < r + 1.2) return false;
    return true;
  };
  for (const { id: name, file } of DRESS) {
    const t0 = performance.now(),
      b = new Build(),
      stock = new Map(),
      near = [];
    let s0 = ctx.solids.length;
    const D = {
      ctx,
      T,
      PLAN,
      low: LOW,
      name,
      b,
      mat,
      free,
      /** How many of something: fewer on phones. */
      some: (n, k = 0.4) => (LOW ? Math.max(1, Math.round(n * k)) : n),
      /** Draw a thing once, at 0, 0, 0 facing +z. make(build) */
      stock(id, make) {
        const q = new Build();
        q.lent = true;
        make(q);
        stock.set(id, q);
        return id;
      },
      /** Set a thing from the stock down. solid: [w, d, h] makes it firm (turned with it). fit: radius it needs, 0 = do not check. Gives false where there is no room. */
      put(id, x, z, ry = 0, { y = 0, s = 1, solid = null, fit = solid ? Math.hypot(solid[0], solid[1]) / 2 : 0.3, ok, cam = false } = {}) {
        if (fit && !free(x, z, fit * s, { ok, y })) return false;
        b.copy(stock.get(id), x, y, z, ry, s);
        if (solid) {
          const [w, d, h] = solid,
            c = Math.cos(ry),
            n = Math.sin(ry);
          ctx.solid(
            [
              [-1, -1],
              [1, -1],
              [1, 1],
              [-1, 1],
            ].map(([p, q]) => [x + ((p * w * c) / 2) * s + ((q * d * n) / 2) * s, z - ((p * w * n) / 2) * s + ((q * d * c) / 2) * s]),
            y,
            y + h * s,
            cam,
          );
        }
        return true;
      },
      /** f(dt, distance to the player, time, player), only while he is within r metres of x, z and on about the same height (dy). For everything that moves. */
      alive(x, z, r, f, { y = 0, dy = 12 } = {}) {
        near.push({ x, z, r, y, dy, f });
      },
      breath: ctx.breath,
    };
    try {
      const m = await import('../../' + file);
      await m.default(D);
      if (b.vn) {
        const g = b.mesh(mat);
        g.name = `dress ${name}`;
        ctx.scene.add(g);
      }
      D.done?.();
    } catch (e) {
      console.error(`dress_${name}:`, e.stack ?? e);
    }
    if (near.length)
      ctx.update((dt, t, P) => {
        for (const q of near) {
          const d = Math.hypot(P.x - q.x, P.z - q.z);
          if (d < q.r && Math.abs(P.y - q.y) < q.dy) q.f(dt, d, t, P);
        }
      });
    for (let i = s0; i < ctx.solids.length; i++) ctx.solids[i].by = name;
    (ctx.dress ??= {})[name] = { tri: Math.round(b.in / 3), solids: ctx.solids.length - s0, ms: Math.round(performance.now() - t0) };
    await ctx.breath?.();
  }
}
