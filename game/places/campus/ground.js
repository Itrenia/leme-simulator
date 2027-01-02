// The ground of the campus: grass, roads, walks, paving of the learning spine, beds and low walls, the covered walkway.
// All flat surfaces are ONE mesh in painter's order (no depth write): nothing can z-fight, later calls lie on top. ctx.land tells landscape.js what is where.
import { Build, painted, canvas, rnd, R, V, U } from '../../engine/kit.js';
export const part = { kind: 'place', order: 10, title: 'the ground and the paths', weight: 3, first: true };
export default function (ctx, { T, PLAN }) {
  const { w, W, inside, inset, smooth } = PLAN,
    S = PLAN.S,
    b = new Build(),
    glass = new Build(),
    lines = [],
    beds = [],
    mounds = [];
  const POND = smooth(PLAN.POND, 6, 3),
    COURT = PLAN.B2.courts[0],
    HOST = Object.values(PLAN.HOSTEL).map((h) => h.outer),
    BLD = [PLAN.B1.outer, PLAN.B2.outer, PLAN.B3.outer, PLAN.B5.outer, PLAN.CC.outer, ...HOST, PLAN.SRC.outer];
  const segD = (p, x, z) => {
    let d = 1e9;
    for (let i = 1; i < p.length; i++) {
      const [ax, az] = p[i - 1],
        dx = p[i][0] - ax,
        dz = p[i][1] - az,
        t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t));
    }
    return d;
  };
  const ringD = (p, x, z) => segD([...p, p[0]], x, z),
    inB = (x, z, m = 0) => BLD.some((p) => (inside(p, x, z) && !inside(COURT, x, z)) || (m > 0 && ringD(p, x, z) < m));

  // ---- the flat mesh. kind: 0 asphalt, 1 granite slabs, 2 washed concrete, 3 timber boards, 4 paint, 5 small dark pavers, 6 mulch
  const F = { p: [], c: [], u: [], k: [] },
    C = new T.Color(),
    Y = 0.015;
  const tri = (a, bb, c, ua, ub, uc, col, k) => {
    C.set(col);
    if ((bb[0] - a[0]) * (c[1] - a[1]) - (bb[1] - a[1]) * (c[0] - a[0]) > 0) {
      [bb, c] = [c, bb];
      [ub, uc] = [uc, ub];
    }
    for (const [q, u] of [
      [a, ua],
      [bb, ub],
      [c, uc],
    ]) {
      F.p.push(q[0], Y, q[1]);
      F.c.push(C.r, C.g, C.b);
      F.u.push(u[0], u[1]);
      F.k.push(k);
    }
  };
  const quad = (a, bb, c, d, ua, ub, uc, ud, col, k) => {
    tri(a, bb, c, ua, ub, uc, col, k);
    tri(a, c, d, ua, uc, ud, col, k);
  };
  const fill = (poly, col, k = 2, ang = 0) => {
    const P = poly.map(([x, z]) => new T.Vector2(x, z)),
      c = Math.cos(ang),
      s = Math.sin(ang),
      uv = (q) => [q.x * c + q.y * s, q.y * c - q.x * s];
    for (const f of T.ShapeUtils.triangulateShape(P, [])) {
      const q = f.map((i) => P[i]);
      tri(...q.map((v) => [v.x, v.y]), ...q.map(uv), col, k);
    }
  };
  /** Offsets a line sideways, corners mitred. */
  const off = (p, d) =>
    p.map((q, i) => {
      const a = p[Math.max(0, i - 1)],
        c = p[Math.min(p.length - 1, i + 1)],
        n = (u, v) => {
          const l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1;
          return [-(v[1] - u[1]) / l, (v[0] - u[0]) / l];
        },
        n1 = i ? n(a, q) : n(q, c),
        n2 = i < p.length - 1 ? n(q, c) : n1,
        m = 1 / Math.max(0.5, 1 + n1[0] * n2[0] + n1[1] * n2[1]);
      return [q[0] + (n1[0] + n2[0]) * d * m, q[1] + (n1[1] + n2[1]) * d * m];
    });
  const ribbon = (p, wd, col, k, side = 0) => {
    const A = off(p, side - wd / 2),
      B = off(p, side + wd / 2);
    let l = 0;
    for (let i = 1; i < p.length; i++) {
      const L = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
      quad(A[i - 1], A[i], B[i], B[i - 1], [l, -wd / 2], [l + L, -wd / 2], [l + L, wd / 2], [l, wd / 2], col, k);
      l += L;
    }
  };
  /** Walks a line in steps; f(x, z, dirx, dirz, at) */
  const along = (p, step, f, from = 0) => {
    let next = from,
      l = 0;
    for (let i = 1; i < p.length; i++) {
      const dx = p[i][0] - p[i - 1][0],
        dz = p[i][1] - p[i - 1][1],
        L = Math.hypot(dx, dz) || 1;
      while (next <= l + L) {
        const t = (next - l) / L;
        f(p[i - 1][0] + dx * t, p[i - 1][1] + dz * t, dx / L, dz / L, next);
        next += step;
      }
      l += L;
    }
  };
  const curve = (p, r = 14, n = 5) => {
    const o = [p[0]];
    for (let i = 1; i < p.length - 1; i++) {
      const q = p[i],
        a = p[i - 1],
        c = p[i + 1],
        la = Math.hypot(a[0] - q[0], a[1] - q[1]),
        lc = Math.hypot(c[0] - q[0], c[1] - q[1]),
        k = Math.min(r, la * 0.45, lc * 0.45),
        A = [q[0] + ((a[0] - q[0]) / la) * k, q[1] + ((a[1] - q[1]) / la) * k],
        B = [q[0] + ((c[0] - q[0]) / lc) * k, q[1] + ((c[1] - q[1]) / lc) * k];
      for (let t = 0; t <= n; t++) {
        const u = t / n;
        o.push([(1 - u) ** 2 * A[0] + 2 * u * (1 - u) * q[0] + u * u * B[0], (1 - u) ** 2 * A[1] + 2 * u * (1 - u) * q[1] + u * u * B[1]]);
      }
    }
    o.push(p[p.length - 1]);
    return o;
  };

  // the low block at the north end of building 3 (garden on the roof, academic.js builds it) and its paved yard
  const PODIUM = W([
      [485.5, 339],
      [500, 324],
      [522, 320],
      [549, 340],
      [541, 369],
      [509, 354],
    ]),
    YARD = W([
      [520, 319],
      [556, 314],
      [589, 318],
      [588, 344],
      [572, 370],
      [541, 370],
      [549, 340],
    ]);
  Object.assign((ctx.land ??= {}), {
    PODIUM,
    YARD,
    BAYS: [
      [545.5, 354],
      [543, 363],
      [537, 331],
      [528, 324],
    ],
  });
  // ---- lines: roads, walks, drop-off
  const ROADS = PLAN.ROADS.map((r) => ({
    ...r,
    p: curve(
      r.name === 'campus road north'
        ? W([
            [416, 100],
            [429, 148],
            [446, 197],
            [470, 235],
            [455, 300],
            [448, 325],
            [300, 345],
            [180, 352],
          ])
        : r.p,
      20,
    ),
  })); // the north road is moved 4 m west of PLAN: there it cuts the corner of block 53
  const COV = W([
    [423, 410],
    [443, 381],
    [463, 350],
    [490, 313],
    [520, 285],
    [540, 268],
    [556, 252],
  ]); // PLAN's line, moved off the wall of building 3
  const WALKS = PLAN.WALKS.map((q) => ({
    ...q,
    p: curve(q.roof ? COV : q.name === 'from MRT' ? [[-204.4, 47.2], ...q.p.slice(1)] : q.p, 9),
  }));
  const D = PLAN.DROPOFF,
    [dx0, dz0] = D.c,
    stad = (r, h = D.len / 2 - D.r) => {
      const o = [];
      for (let i = 0; i <= 14; i++) {
        const a = Math.PI + (i / 14) * Math.PI;
        o.push([dx0 + Math.cos(a) * r, dz0 - h + Math.sin(a) * r]);
      }
      for (let i = 0; i <= 14; i++) {
        const a = (i / 14) * Math.PI;
        o.push([dx0 + Math.cos(a) * r, dz0 + h + Math.sin(a) * r]);
      }
      return o;
    },
    stem = [
      [dx0, dz0 + D.len / 2 - 3],
      [dx0, w(405, 622)[1]],
    ];
  lines.push(
    ...ROADS.map((r) => ({ p: r.p, w: r.w, road: true })),
    { p: stem, w: 8, road: true },
    ...WALKS.map((q) => ({ p: q.p, w: q.w })),
  );
  const onRoad = (x, z, m = 0) =>
      lines.some((l) => l.road && segD(l.p, x, z) < l.w / 2 + m) ||
      Math.hypot(x - dx0, Math.max(0, Math.abs(z - dz0) - (D.len / 2 - D.r))) < D.r + m,
    onWalk = (x, z, m = 0) => lines.some((l) => !l.road && segD(l.p, x, z) < l.w / 2 + m);

  // aprons of pale concrete round every building, then roads, then walks, then paint
  for (const p of BLD) if (p !== PLAN.SRC.outer) fill(inset(p, HOST.includes(p) ? -1.8 : -3.2), '#96958f', 2);
  fill(COURT, '#8f8d88', 1, 0.1);
  for (const c of PLAN.B1.courts) fill(c, '#a7a49c', 1);
  fill(PLAN.B2.courts[1], '#8f8d88', 1);
  for (const r of ROADS.slice(0, 3)) for (const s of [-1, 1]) ribbon(r.p, 1.9, '#aeaba2', 2, s * (r.w / 2 + 2.6));
  for (const r of ROADS) ribbon(r.p, r.w, r.w > 10 ? '#55585a' : '#5b5d5d', 0);
  ribbon(stem, 8, '#5b5d5d', 0);
  fill(stad(D.r + 3), '#a9a59b', 1);
  fill(stad(D.r), '#5a5752', 5);
  fill(stad(D.r - 6.4), '#a9a59b', 1);
  fill(inset(PODIUM, -1.6), '#96958f', 2);
  fill(YARD, '#57534f', 5);
  // the learning spine: long granite bands fanning out to the main road
  {
    const lerp = (a, c, t) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t],
      A = W([
        [90, 438],
        [68, 520],
      ]),
      B = W([
        [163, 451],
        [159, 502],
      ]),
      Cc = W([
        [258.5, 449.5],
        [259, 476.5],
      ]),
      Dd = W([
        [284, 449],
        [284, 480.5],
      ]),
      E = W([
        [366, 449.4],
        [374, 497],
      ]),
      G = W([
        [372, 449.5],
        [386, 480],
      ]),
      N = 13,
      G1 = ['#8b8780', '#a39e94', '#6f6e6c', '#98938a', '#b0aba0', '#7d7a76', '#9e998f'];
    for (const [P, Q] of [
      [A, B],
      [B, Cc],
      [Cc, Dd],
      [Dd, E],
      [E, G],
    ])
      for (let i = 0; i < N; i++) {
        const a = lerp(...P, i / N),
          c = lerp(...P, (i + 1) / N),
          d = lerp(...Q, (i + 1) / N),
          e = lerp(...Q, i / N),
          l = Math.hypot(e[0] - a[0], e[1] - a[1]),
          h = Math.hypot(c[0] - a[0], c[1] - a[1]),
          g = Math.hypot(d[0] - e[0], d[1] - e[1]);
        quad(a, e, d, c, [a[0], i * 3], [a[0] + l, i * 3], [a[0] + l, i * 3 + g], [a[0], i * 3 + h], G1[(i * 3) % 7], 1);
      }
  }
  fill(
    W([
      [424, 449],
      [440, 453],
      [530, 462],
      [660, 470],
      [662, 486],
      [530, 478.5],
      [441, 474.5],
      [424, 471],
    ]),
    '#aaa69c',
    1,
    0.08,
  );
  {
    const lp = (a, c, t) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t],
      X = [
        [
          W([
            [441, 453.4],
            [441, 474.4],
          ]),
        ],
        [
          W([
            [530, 462],
            [530, 478.4],
          ]),
        ],
        [
          W([
            [660, 470],
            [662, 486],
          ]),
        ],
      ].map((q) => q[0]),
      G2 = ['#98938a', '#b0aba0', '#8b8780', '#a9a498', '#7d7a76', '#b0aba0', '#9e998f', '#8b8780', '#a39e94'];
    for (let k = 0; k < 2; k++)
      for (let i = 0; i < 9; i++) {
        const a = lp(...X[k], i / 9),
          c = lp(...X[k], (i + 1) / 9),
          d = lp(...X[k + 1], (i + 1) / 9),
          e = lp(...X[k + 1], i / 9),
          l = Math.hypot(e[0] - a[0], e[1] - a[1]);
        quad(a, e, d, c, [a[0], i * 3], [a[0] + l, i * 3], [a[0] + l, i * 3 + 1.3], [a[0], i * 3 + 1.4], G2[i], 1);
      }
  }
  fill(
    W([
      [424.7, 417],
      [388, 419],
      [398, 338],
      [411, 338],
      [426, 405],
    ]),
    '#8f8d88',
    1,
    1.5,
  );
  fill(
    W([
      [391, 477.7],
      [440, 453],
      [441, 474.5],
      [420, 484],
      [414, 500],
      [396, 500],
      [380, 507],
    ]),
    '#b0aca2',
    1,
    0.7,
  );
  for (const q of WALKS)
    if (!/spine/.test(q.name)) {
      ribbon(q.p, q.w + 0.36, '#8a8983', 4);
      ribbon(q.p, q.w, q.name === 'covered walk' ? '#a8a69f' : q.w > 5 ? '#aaa59a' : '#b3b0a7', q.w > 5 ? 1 : 2);
    }
  // paint: lanes, double yellow lines, zebra crossings where a walk meets a road
  const paint = (x, z, dx, dz, l, wd, col = '#dcdad0') => {
    const a = [x - (dx * l) / 2 - (dz * wd) / 2, z - (dz * l) / 2 + (dx * wd) / 2],
      c = [x + (dx * l) / 2 - (dz * wd) / 2, z + (dz * l) / 2 + (dx * wd) / 2],
      d = [x + (dx * l) / 2 + (dz * wd) / 2, z + (dz * l) / 2 - (dx * wd) / 2],
      e = [x - (dx * l) / 2 + (dz * wd) / 2, z - (dz * l) / 2 - (dx * wd) / 2];
    quad(a, c, d, e, [0, 0], [l, 0], [l, wd], [0, wd], col, 4);
  };
  {
    // square marks and a lane in the yard of the low block
    const m = PLAN.centre(YARD);
    for (const [a, c] of [
      [-9, -5],
      [-4, 6],
      [6, 0],
      [1, -12],
    ])
      for (const [x, z, dx, dz] of [
        [0, -0.9, 1, 0],
        [0, 0.9, 1, 0],
        [-0.9, 0, 0, 1],
        [0.9, 0, 0, 1],
      ])
        paint(m[0] + a + x, m[1] + c + z, dx, dz, 1.95, 0.14);
  }
  const cross = [];
  for (const r of ROADS)
    for (const q of WALKS)
      for (let i = 1; i < q.p.length; i++)
        for (let j = 1; j < r.p.length; j++) {
          const [a, c] = [q.p[i - 1], q.p[i]],
            [d, e] = [r.p[j - 1], r.p[j]],
            ux = c[0] - a[0],
            uz = c[1] - a[1],
            vx = e[0] - d[0],
            vz = e[1] - d[1],
            k = ux * vz - uz * vx,
            t = ((d[0] - a[0]) * vz - (d[1] - a[1]) * vx) / k,
            u = ((d[0] - a[0]) * uz - (d[1] - a[1]) * ux) / k;
          if (Math.abs(k) > 1e-6 && t >= 0 && t <= 1 && u >= 0 && u <= 1) {
            const l = Math.hypot(vx, vz);
            cross.push([a[0] + ux * t, a[1] + uz * t, vx / l, vz / l, r.w]);
          }
        }
  const nearX = (x, z, m) => cross.some((c) => Math.hypot(c[0] - x, c[1] - z) < m),
    otherRoad = (r, x, z, m = 0) =>
      ROADS.some((o) => o !== r && segD(o.p, x, z) < o.w / 2 + m) ||
      (r.name === 'south road' && Math.abs(x - dx0) < 4 + m && z < stem[1][1]);
  for (const r of ROADS) {
    const lanes = r.w > 20 ? [-7.3, -3.9, 3.9, 7.3] : r.w > 12 ? [-3.6, 3.6] : [0];
    for (const o of lanes)
      along(
        off(r.p, o),
        6,
        (x, z, dx, dz) => {
          if (!otherRoad(r, x, z, 1) && !nearX(x, z, 6)) paint(x, z, dx, dz, 2.6, 0.13);
        },
        2,
      );
    for (const s of [-1, 1])
      for (const e of [0.35, 0.62])
        along(
          off(r.p, s * (r.w / 2 - e)),
          3,
          (x, z, dx, dz) => {
            if (!otherRoad(r, x, z, 0.4) && !nearX(x, z, 5)) paint(x, z, dx, dz, 3.02, 0.1, '#cfa935');
          },
          1.5,
        );
    if (r.w > 12) for (const o of [-0.7, 0.7]) ribbon(r.p, 0.14, '#dcdad0', 4, o);
  }
  for (const [x, z, dx, dz, wd] of cross) {
    for (let o = -wd / 2 + 0.6; o < wd / 2 - 0.3; o += 1.1) paint(x - dz * o, z + dx * o, dx, dz, 3.4, 0.55, '#e6e4da');
    for (const s of [-1, 1]) paint(x + dx * s * 3.4, z + dz * s * 3.4, -dz, dx, wd - 1.2, 0.25);
  }

  // ---- kerbs
  const kerb = (p, h = 0.13, t = 0.2, col = '#a5a49d', skip = () => false) => {
    const run = [];
    const flush = () => {
      if (run.length > 1) {
        const a = run[0],
          c = run[run.length - 1],
          L = Math.hypot(c[0] - a[0], c[1] - a[1]);
        b.box(col, (a[0] + c[0]) / 2, -0.03, (a[1] + c[1]) / 2, L + 0.03, h + 0.03, t, -Math.atan2(c[1] - a[1], c[0] - a[0]));
      }
      run.length = 0;
    };
    for (let i = 1; i < p.length; i++) {
      const [a, c] = [p[i - 1], p[i]],
        L = Math.hypot(c[0] - a[0], c[1] - a[1]),
        n = Math.max(1, Math.ceil(L / 1.5));
      for (let j = 0; j <= n; j++) {
        const q = [a[0] + ((c[0] - a[0]) * j) / n, a[1] + ((c[1] - a[1]) * j) / n];
        if (skip(...q)) flush();
        else run.push(q);
      }
      flush();
    }
  };
  for (const r of ROADS) {
    for (const s of [-1, 1])
      kerb(off(r.p, s * (r.w / 2 + 0.1)), 0.13, 0.2, '#a5a49d', (x, z) => otherRoad(r, x, z) || onWalk(x, z, 0.2) || inB(x, z));
    if (r.w > 20) {
      kerb(off(r.p, 0.9), 0.16, 0.2, '#a5a49d', (x, z) => otherRoad(r, x, z));
      kerb(off(r.p, -0.9), 0.16, 0.2, '#a5a49d', (x, z) => otherRoad(r, x, z));
    }
  }
  {
    const o = stad(D.r + 0.1);
    kerb([...o, o[0]], 0.12, 0.2, '#b6b3aa', (x, z) => z > dz0 + 20 && Math.abs(x - dx0) < 4.4);
    for (const s of [-1, 1])
      kerb([
        [dx0 + s * 4.1, dz0 + D.len / 2 - 0.6],
        [dx0 + s * 4.1, stem[1][1] - 4],
      ]);
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (1.14 + i * 0.09),
        x = dx0 + Math.cos(a) * 13,
        z = dz0 - 18 + Math.sin(a) * 13;
      b.cyl('#b9bcbb', x, 0, z, 0.07, 0.85, 0.07, -10);
      if (ctx.low) b.cyl('#4f5557', x, 0.7, z, 0.079, 0.06, 0.079, 10);
      (ctx.land.bollards ??= []).push([x, z]);
      ctx.disc(x, z, 0.1, 0, 0.9);
    }
  }

  // ---- beds: a low granite wall one can sit on, mulch inside. landscape.js plants them
  const bed = (poly, kind, h = 0.46, o = {}) => {
    fill(poly, '#4b3d2e', 6);
    const P = o.sharp ? poly : smooth(poly, 1.6, 4),
      Q = inset(P, 0.34),
      n = P.length;
    const g = [],
      nn = [];
    const q4 = (a, ya, c, yc, d, yd, e, ye) => {
      const A = V(a[0], ya, a[1]),
        B = V(c[0], yc, c[1]),
        Cc = V(d[0], yd, d[1]),
        E = V(e[0], ye, e[1]),
        m = B.clone().sub(A).cross(Cc.clone().sub(A)).normalize();
      for (const v of [A, B, Cc, A, Cc, E]) {
        g.push(v.x, v.y, v.z);
        nn.push(m.x, m.y, m.z);
      }
    };
    let ar = 0;
    for (let i = 0, j = n - 1; i < n; j = i++) ar += P[j][0] * P[i][1] - P[i][0] * P[j][1];
    for (let i = 0; i < n; i++) {
      let j = (i + 1) % n,
        I = i,
        J = j;
      if (ar > 0) [I, J] = [j, i];
      q4(P[I], 0, P[J], 0, P[J], h, P[I], h);
      q4(P[I], h, P[J], h, Q[J], h, Q[I], h);
      q4(Q[J], h - 0.14, Q[I], h - 0.14, Q[I], h, Q[J], h);
    }
    const G = new T.BufferGeometry();
    G.setAttribute('position', new T.Float32BufferAttribute(g, 3));
    G.setAttribute('normal', new T.Float32BufferAttribute(nn, 3));
    b.add(G, o.col ?? '#b8b5ab');
    const V2 = Q.map(([x, z]) => new T.Vector2(x, z)),
      s = new T.BufferGeometry(),
      sp = [],
      sn = [];
    for (const f of T.ShapeUtils.triangulateShape(V2, [])) {
      let t = f.map((i) => V2[i]);
      if ((t[1].x - t[0].x) * (t[2].y - t[0].y) - (t[1].y - t[0].y) * (t[2].x - t[0].x) > 0) t = [t[0], t[2], t[1]];
      for (const v of t) {
        sp.push(v.x, h - 0.12, v.y);
        sn.push(0, 1, 0);
      }
    }
    s.setAttribute('position', new T.Float32BufferAttribute(sp, 3));
    s.setAttribute('normal', new T.Float32BufferAttribute(sn, 3));
    b.add(s, o.soil ?? '#4d6030');
    ctx.solid(poly, 0, h, false);
    beds.push({ poly: Q, kind, y: h - 0.12, out: P });
  };
  bed(
    W([
      [297, 474.5],
      [352, 474.5],
      [365, 481.5],
      [360, 488.5],
      [345, 486.5],
      [300, 478.6],
    ]),
    'spine',
  );
  bed(
    W([
      [180, 472.5],
      [232, 471.5],
      [236, 477.5],
      [226, 480.5],
      [188, 488.5],
    ]),
    'spine',
  );
  bed(smooth(inset(COURT, 3.2), 3, 4), 'court');
  bed(
    W([
      [414, 347],
      [446, 339],
      [456, 344],
      [436, 376],
      [419, 402],
      [414, 402],
    ]),
    'grove',
  );
  bed(
    W([
      [466, 306],
      [483, 310],
      [466, 333],
      [457, 340],
      [459, 327],
    ]),
    'grove',
  );
  bed(
    W([
      [478, 243],
      [497, 239.5],
      [520, 246],
      [510, 257],
      [492, 253],
      [475, 257],
    ]),
    'garden',
  );
  bed(
    W([
      [575, 484.5],
      [660, 490],
      [662, 500],
      [585, 497],
    ]),
    'spine',
  );
  for (const q of [
    [
      [454, 475.6],
      [479, 476.8],
      [479, 481.6],
      [456, 480.4],
    ],
    [
      [494, 477.6],
      [519, 478.8],
      [519, 483.4],
      [494, 482.2],
    ],
    [
      [538, 480.2],
      [561, 481.6],
      [561, 484],
      [538, 482.8],
    ],
  ])
    bed(W(q), 'spine');
  bed(stad(3.4, D.len / 2 - D.r - 2), 'island', 0.4, { sharp: true });
  // steps of planting: two lower tiers on the sunny side of the spine beds, as seats
  for (const [a, c, n] of [
    [w(303, 473.4), w(348, 473.4), 2],
    [w(186, 471.5), w(228, 470.6), 2],
  ]) {
    const L = Math.hypot(c[0] - a[0], c[1] - a[1]),
      r = -Math.atan2(c[1] - a[1], c[0] - a[0]);
    for (let i = 0; i < n; i++)
      b.box(i ? '#9a978f' : '#c0bcb1', (a[0] + c[0]) / 2, 0, (a[1] + c[1]) / 2 - 0.45 * i - 0.1, L - i * 3, 0.3 - i * 0.14, 0.5, r);
    ctx.rbox((a[0] + c[0]) / 2, (a[1] + c[1]) / 2 - 0.2, L, 0.5, r, 0, 0.31);
  }
  // curved stone steps by the pavilion lawn (they face the stage)
  {
    const [cx, cz] = PLAN.HOUSES[2].c;
    for (let k = 0; k < 3; k++)
      for (let i = 0; i < 13; i++) {
        const a = 0.35 + i * 0.13,
          r = 13.6 + k * 0.75,
          x = cx + Math.cos(a) * r,
          z = cz + Math.sin(a) * r;
        if (onRoad(x, z, 1) || onWalk(x, z, 0.6)) continue;
        b.box(k % 2 ? '#aeaba2' : '#bbb8ae', x, 0, z, 0.72, 0.16 + k * 0.15, r * 0.131, -a);
      }
    for (let i = 0; i < 6; i++) {
      const a = 0.4 + i * 0.26,
        r = 14.3,
        x = cx + Math.cos(a) * r,
        z = cz + Math.sin(a) * r;
      if (onRoad(x, z, 1.5) || onWalk(x, z, 1)) continue;
      ctx.rbox(x, z, 1.7, 3.6, -a, 0, 0.32);
    }
  }

  // ---- covered walkway: slim dark columns in pairs, flat roof of grey panels, one glass strip
  {
    const p = WALKS[0].p,
      wd = 4.3,
      H = 2.95,
      A = off(p, -wd / 2),
      B = off(p, wd / 2),
      g1 = off(p, 0.75),
      g2 = off(p, 1.35),
      slabs = (P, Q, y0, y1, bb, col) => {
        for (let i = 1; i < P.length; i++) {
          const v = [P[i - 1], P[i], Q[i], Q[i - 1]],
            pos = [],
            nor = [],
            f = (a, c, d, e, n) => {
              for (const q of [a, c, d, a, d, e]) {
                pos.push(...q);
                nor.push(...n);
              }
            },
            t = v.map((q) => [q[0], y1, q[1]]),
            u = v.map((q) => [q[0], y0, q[1]]);
          const up = (v[1][0] - v[0][0]) * (v[2][1] - v[0][1]) - (v[1][1] - v[0][1]) * (v[2][0] - v[0][0]) < 0;
          up ? f(t[0], t[1], t[2], t[3], [0, 1, 0]) : f(t[3], t[2], t[1], t[0], [0, 1, 0]);
          up ? f(u[3], u[2], u[1], u[0], [0, -1, 0]) : f(u[0], u[1], u[2], u[3], [0, -1, 0]);
          for (const [m, n] of [
            [0, 1],
            [3, 2],
          ]) {
            const dx = v[n][0] - v[m][0],
              dz = v[n][1] - v[m][1],
              l = Math.hypot(dx, dz) || 1,
              s = m ? 1 : -1,
              nn = [(-dz / l) * s, 0, (dx / l) * s];
            s < 0 ? f(u[m], t[m], t[n], u[n], nn) : f(u[m], u[n], t[n], t[m], nn);
          }
          const g = new T.BufferGeometry();
          g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
          g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
          bb.add(g, col);
        }
      };
    slabs(A, g1, H, H + 0.16, b, '#c3c7c8');
    slabs(g2, B, H, H + 0.16, b, '#c3c7c8');
    slabs(g1, g2, H + 0.05, H + 0.1, glass, '#a9e0d2');
    for (const [q, s] of [
      [-wd / 2, -1],
      [wd / 2, 1],
    ])
      slabs(off(p, q - 0.06), off(p, q + 0.06), H - 0.06, H + 0.22, b, '#5c6468');
    let k = 0;
    along(
      p,
      1.45,
      (x, z, dx, dz) => {
        const r = -Math.atan2(dz, dx);
        b.box('#8f9698', x - dz * -0.7, H + 0.155, z + dx * -0.7, 0.05, 0.02, 2.85, r);
        b.box('#8f9698', x - dz * 1.75, H + 0.155, z + dx * 1.75, 0.05, 0.02, 0.8, r);
        if (k++ % 3 === 0) {
          b.box('#555d61', x, H - 0.16, z, 0.12, 0.16, wd - 0.1, r);
          for (const s of [-1, 1]) {
            const X = x - dz * s * 1.85,
              Z = z + dx * s * 1.85;
            if (inB(X, Z)) continue;
            b.cyl('#555d61', X, 0, Z, 0.055, H, 0.055, 8);
            b.cyl('#777d7f', X, 0, Z, 0.12, 0.03, 0.12, 8);
            ctx.disc(X, Z, 0.09, 0, 2.9);
          }
          if (k % 6 === 1) ctx.lamp(x, 2.7, z, 16, 10, '#fff0d4', 0);
        }
      },
      0.6,
    );
    const tubes = [];
    along(p, 4.35, (x, z, dx, dz) => tubes.push([x, z, -Math.atan2(dz, dx)]), 2.4);
    (ctx.land ??= {}).tubes = tubes.map(([x, z, r]) => [x, H - 0.05, z, r]);
    for (let i = 1; i < p.length; i++) ctx.floor([A[i - 1], A[i], B[i], B[i - 1]], 0, { ceil: H - 0.15, name: 'covered walk' });
  }

  // ---- grass, with a hole for the pond, green mounds of the west garden in the same mesh
  {
    const c0 = [60, -30],
      sh = new T.Shape(
        [
          [-500, -500],
          [500, -500],
          [500, 500],
          [-500, 500],
        ].map(([x, z]) => new T.Vector2(x + c0[0], z + c0[1])),
      );
    sh.holes.push(new T.Path(POND.map(([x, z]) => new T.Vector2(x, z))));
    const g0 = new T.ShapeGeometry(sh),
      P = [],
      N = [],
      ix = g0.index.array,
      gp = g0.attributes.position;
    for (let i = 0; i < ix.length; i += 3) {
      let t = [ix[i], ix[i + 1], ix[i + 2]];
      const [a, c, d] = t.map((j) => [gp.getX(j), gp.getY(j)]);
      if ((c[0] - a[0]) * (d[1] - a[1]) - (c[1] - a[1]) * (d[0] - a[0]) > 0) t = [t[0], t[2], t[1]];
      for (const j of t) {
        P.push(gp.getX(j), -0.02, gp.getY(j));
        N.push(0, 1, 0);
      }
    }
    const mound = (poly, h) => {
      const O = smooth(poly, 3, 3),
        c = PLAN.centre(poly),
        n = O.length,
        L = 5,
        at = (i, k) => {
          const t = k / L,
            q = O[i % n],
            y = h * Math.sin((Math.min(1, t * 1.25) * Math.PI) / 2) ** 1.6;
          const f = t * 0.62;
          return V(q[0] + (c[0] - q[0]) * f, y - 0.03, q[1] + (c[1] - q[1]) * f);
        },
        push = (a, bb, d) => {
          let m = bb.clone().sub(a).cross(d.clone().sub(a)).normalize();
          if (m.y < 0) {
            [bb, d] = [d, bb];
            m.negate();
          }
          m.y += 0.5;
          m.normalize();
          for (const v of [a, bb, d]) {
            P.push(v.x, v.y, v.z);
            N.push(m.x, m.y, m.z);
          }
        };
      for (let i = 0; i < n; i++)
        for (let k = 0; k < L; k++) {
          const a = at(i, k),
            e = at(i + 1, k),
            f = at(i + 1, k + 1),
            g = at(i, k + 1);
          push(a, e, f);
          push(a, f, g);
        }
      const top = V(c[0], h - 0.03, c[1]);
      for (let i = 0; i < n; i++) push(at(i, L), at(i + 1, L), top);
      ctx.solid(inset(poly, 0.7), 0, h, false);
      mounds.push({ poly, h });
    };
    mound(
      W([
        [92, 531],
        [106, 530],
        [140, 572],
        [131, 584],
        [112, 579],
      ]),
      1.5,
    );
    mound(
      W([
        [118, 510],
        [130, 509],
        [159, 560],
        [150, 570],
        [142, 566],
      ]),
      1.2,
    );
    mound(
      W([
        [137, 509],
        [150, 507],
        [164, 550],
        [157, 551],
      ]),
      0.9,
    );
    mound(
      W([
        [95, 560],
        [104, 556],
        [124, 584],
        [118, 590],
        [100, 579],
      ]),
      1,
    );
    mound(
      W([
        [200, 590],
        [250, 597],
        [250, 606],
        [202, 603],
      ]),
      0.9,
    );
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
    const uv = [];
    for (let i = 0; i < P.length; i += 3) uv.push(P[i] / 5, P[i + 2] / 5);
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    const gt = canvas(512, 512, (q, X) => {
      q.fillStyle = '#73823f';
      q.fillRect(0, 0, X, X);
      for (let i = 0; i < 15000; i++) {
        q.strokeStyle = `hsl(${R(62, 88)},${R(26, 42)}%,${R(24, 45)}%)`;
        q.lineWidth = R(0.8, 1.8);
        const x = rnd() * X,
          y = rnd() * X,
          a = rnd() * 6.3,
          l = R(3, 8);
        q.beginPath();
        q.moveTo(x, y);
        q.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
        q.stroke();
      }
    });
    gt.wrapS = gt.wrapT = T.RepeatWrapping;
    // short cuts that everybody takes: grass gives up there
    const F1 = (v) => v.toFixed(2),
      j = (p) => p.map((q) => w(...q)),
      WORN = [
        [
          [
            [446, 483],
            [520, 545],
            [590, 606],
          ],
          0.35,
        ],
        [
          [
            [520, 545],
            [660, 500],
          ],
          0.3,
        ],
        [
          [
            [535, 456],
            [560, 400],
            [592, 352],
          ],
          0.35,
        ],
        [
          [
            [468, 424],
            [500, 398],
            [540, 374],
          ],
          0.25,
        ],
        [
          [
            [230, 352],
            [262, 338],
            [276, 327],
          ],
          0.35,
        ],
        [
          [
            [164, 346],
            [120, 380],
            [97, 440],
          ],
          0.3,
        ],
      ].flatMap(([p, r]) =>
        j(p)
          .slice(1)
          .map((q, i) => [j(p)[i], q, r]),
      );
    const m = new T.MeshStandardMaterial({
      map: gt,
      roughness: 1,
      envMapIntensity: 0.5,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 4,
    });
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vG;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=position.xz;');
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>\nvarying vec2 vG; float gh(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);} float sg(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return distance(p,a+d*clamp(dot(p-a,d)/dot(d,d),0.,1.));} float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+1.),f.x),f.y);}`,
        )
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
float a=gn(vG*.045),b=gn(vG*.21+9.),c=gn(vG*1.3); diffuseColor.rgb*=mix(vec3(.72,.86,.72),vec3(1.22,1.12,.92),a*.6+b*.4)*(.88+.22*c); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.27,.13),smoothstep(.74,.95,b*.7+c*.35)*.35);
float e1=gn(vG*.09+31.),dry=smoothstep(.55,.85,e1+.18*(c-.5)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.27,.10)*(.8+.4*c),dry*.32); diffuseColor.rgb*=mix(1.,.93+.14*smoothstep(-.25,.25,sin((vG.x*.8+vG.y*.6)*1.6)),.6*(1.-dry));
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.09,.15,.045),smoothstep(.62,.74,gn(vG*.33+77.))*.28);
float wp=1e3; ${WORN.map(([a, q, r]) => `wp=min(wp,sg(vG,vec2(${a.map(F1)}),vec2(${q.map(F1)}))-${F1(r)});`).join('')} wp+=(gn(vG*.8)-.5)*.7+(c-.5)*.4; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.27,.21,.12)*(.75+.5*gn(vG*5.)),(1.-smoothstep(-.1,.75,wp))*.8);`,
        );
    };
    m.customProgramCacheKey = () => 'leme-grass';
    const mesh = new T.Mesh(g, m);
    mesh.receiveShadow = true;
    scene(mesh);
    ctx.land.grass = mesh;
  }
  function scene(m) {
    ctx.scene.add(m);
    return m;
  }

  // ---- flat mesh material: patterns drawn in metres, no textures
  {
    const g = new T.BufferGeometry(),
      n = new Float32Array(F.p.length);
    for (let i = 1; i < n.length; i += 3) n[i] = 1;
    g.setAttribute('position', new T.Float32BufferAttribute(F.p, 3));
    g.setAttribute('normal', new T.BufferAttribute(n, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(F.c, 3));
    g.setAttribute('pat', new T.Float32BufferAttribute(F.u, 2));
    g.setAttribute('kind', new T.Float32BufferAttribute(F.k, 1));
    const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, envMapIntensity: 0.6, depthWrite: false });
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nattribute vec2 pat;attribute float kind;varying vec2 vP;varying float vK;varying vec2 vG;',
        )
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=pat;vK=kind;vG=position.xz;');
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
varying vec2 vP;varying float vK;varying vec2 vG; float gh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.3);} float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+1.),f.x),f.y);}
float joint(vec2 q,vec2 sz,float t){vec2 w=fwidth(q)+1e-5,d=min(fract(q/sz),1.-fract(q/sz))*sz;vec2 l=(1.-smoothstep(vec2(t),vec2(t)+w*1.2,d))*clamp(t*3./w,0.,1.);return max(l.x,l.y);}`,
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
float far=clamp(1.-fwidth(vG.x+vG.y)*4.,0.,1.),big=gn(vG*.16),mid=gn(vG*1.1),fine=mix(.5,gh(floor(vG*46.)),far); vec3 c=diffuseColor.rgb; float K=floor(vK+.5);
if(K<.5){c*=.8+.22*big+.1*mid+.2*(fine-.5);c*=1.-.16*smoothstep(.62,.7,gn(vG*.4+3.));}
else if(K<1.5){vec2 q=vP;q.x+=mod(floor(q.y/.6),2.)*.6;vec2 id=floor(q/vec2(1.2,.6));c*=.9+.17*gh(id+.5)*far+.08*(1.-far)+.14*(fine-.5);c*=1.-.42*joint(q,vec2(1.2,.6),.006);c*=.9+.16*big;}
else if(K<2.5){c*=.86+.2*big+.07*mid+.2*(fine-.5);c*=1.-.35*joint(vP,vec2(3.),.008);}
else if(K<3.5){vec2 id=floor(vP/vec2(.145,2.4)+vec2(0.,gh(vec2(floor(vP.x/.145),1.))));c*=.78+.36*gh(id+.3)*far+.18*(1.-far)+.12*(gn(vP*vec2(60.,3.))-.5)*far;c*=1.-.65*joint(vP,vec2(.145,900.),.005);}
else if(K<4.5){c*=.82+.2*mid;c*=.94+.12*fine;}
else if(K<5.5){vec2 q=vG;q.x+=mod(floor(q.y/.11),2.)*.11;vec2 id=floor(q/vec2(.22,.11));c*=.78+.4*gh(id+.5)*far+.2*(1.-far);c*=1.-.35*joint(q,vec2(.22,.11),.004);}
else{c*=.6+.6*fine*far+.3*(1.-far)+.2*mid;}
diffuseColor.rgb=c;`,
        );
    };
    m.customProgramCacheKey = () => 'leme-flat';
    ctx.land.flatMat = m;
    const mesh = new T.Mesh(g, m);
    mesh.receiveShadow = true;
    mesh.renderOrder = 1;
    scene(mesh);
    ctx.land.flat = mesh;
  }
  const bm = b.mesh(painted({ roughness: 0.8 }, 0.7));
  scene(bm);
  const gm = glass.mesh(
    new T.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.55, roughness: 0.1, metalness: 0.1, depthWrite: false }),
    false,
  );
  scene(gm);
  ctx.land.solidMeshes = [bm, gm];

  Object.assign(ctx.land, {
    POND,
    segD,
    ringD,
    inB,
    onRoad,
    onWalk,
    off,
    along,
    curve,
    lines,
    beds,
    mounds,
    BLD,
    COURT,
    COV: WALKS[0].p,
    WALKS,
    ROADS,
    cross,
    stad,
    /** Is there anything hard here (building, road, walk, paving, bed)? m = margin in metres. */
    hard: (() => {
      const plaza = [
        W([
          [90, 438],
          [163, 451],
          [165, 450],
          [284, 449],
          [390, 449],
          [390, 480],
          [376, 500],
          [259, 477],
          [159, 502],
          [68, 520],
        ]),
        W([
          [424, 449],
          [440, 453],
          [530, 462],
          [660, 470],
          [662, 486],
          [530, 478.5],
          [441, 474.5],
          [424, 471],
        ]),
        W([
          [424.7, 417],
          [388, 419],
          [398, 338],
          [411, 338],
          [426, 405],
        ]),
        W([
          [391, 477.7],
          [440, 453],
          [441, 474.5],
          [420, 484],
          [414, 500],
          [396, 500],
          [380, 507],
        ]),
        YARD,
        PODIUM,
      ];
      return (x, z, m = 0) =>
        inB(x, z, m + 3.3) ||
        inside(COURT, x, z) ||
        onRoad(x, z, m + 0.3) ||
        onWalk(x, z, m + 0.2) ||
        plaza.some((p) => inside(p, x, z) || ringD(p, x, z) < m) ||
        beds.some((q) => inside(q.out, x, z) || ringD(q.out, x, z) < m) ||
        Math.hypot(x - dx0, Math.max(0, Math.abs(z - dz0) - 18)) < 14.3 + m;
    })(),
  });
  ctx.land.tris = F.p.length / 9;
}
