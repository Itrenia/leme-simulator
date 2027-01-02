// Fab Lab, building 5: level 1 workshops and level 2 (laser, 3D print, electronics, Makerspace 2), joined by a round spiral stair.
// Local frame: x east along the south front, z south (so the room lies at z < 0), taken from PLAN.ROOM.fablab.
import { Build, canvas } from '../../engine/kit.js';
import { atlas, materials, MAT, Level, Movers, kit, chairGeo, printerGeo, COL, furnish } from './fablab_kit.js';
import { work } from './fablab_work.js';
import { folk } from './fablab_people.js';
export const part = { kind: 'place', order: 100, title: 'the Fab Lab', weight: 6 };

export default async function (ctx, { T, PLAN }) {
  const breath = () => ctx.breath?.();
  const poly = PLAN.ROOM.fablab.poly,
    O = poly[5],
    E = poly[4],
    len = Math.hypot(E[0] - O[0], E[1] - O[1]),
    c = (E[0] - O[0]) / len,
    s = -(E[1] - O[1]) / len,
    r0 = Math.atan2(s, c),
    PI = Math.PI;
  const W = (x, z) => [O[0] + c * x + s * z, O[1] - s * x + c * z],
    loc = ([X, Z]) => {
      const x = X - O[0],
        z = Z - O[1];
      return [c * x - s * z, s * x + c * z];
    };
  const [A, B, C, D, E1, F] = poly.map(loc),
    P2 = [A, B, C, D, E1, F],
    Y2 = PLAN.LEVEL[2];
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
    dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const xr = (z) => {
    const h = [];
    P2.forEach((a, i) => {
      const b = P2[(i + 1) % 6];
      if (a[1] > z !== b[1] > z) h.push(a[0] + ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]));
    });
    return h.length ? [Math.min(...h) + 0.2, Math.max(...h) - 0.2] : [0, 0];
  };
  const at = atlas();
  materials(at);
  const G = new Level(ctx, W, r0, 0, at.cells),
    U = new Level(ctx, W, r0, Y2, at.cells),
    K = kit;
  const GM = new Movers(40, MAT.move),
    UM = new Movers(150, MAT.move);
  const chairsG = [],
    chairsU = [],
    printers = [];
  // people of the ground sit at z < front; west(t, d): t metres along the west wall from its south end, d metres into the room
  const wl = dist(A, B),
    wd = [(B[0] - A[0]) / wl, (B[1] - A[1]) / wl],
    wn = [-wd[1], wd[0]],
    west = (t, d) => [A[0] + wd[0] * t + wn[0] * d, A[1] + wd[1] * t + wn[1] * d],
    wr = Math.atan2(wn[0], wn[1]);
  await breath();

  // ================================================================ the spiral stair
  const SC = [14, -9.4],
    a0 = PI,
    turn = 2.5 * PI,
    R1 = 2.02,
    Rh = 2.16,
    land = [1.5 * PI, 1.5 * PI + 0.86],
    pt = (a, r) => [SC[0] + Math.cos(a) * r, SC[1] + Math.sin(a) * r];
  const stair = new Build(),
    step = 28;
  {
    const wedge = (a, b, ri, ro, h) => {
      const sh = new T.Shape(
          [
            [a, ri],
            [a, ro],
            [b, ro],
            [b, ri],
          ].map(([q, r]) => new T.Vector2(Math.cos(q) * r, -Math.sin(q) * r)),
        ),
        g = new T.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false });
      g.rotateX(-PI / 2);
      return g;
    };
    const HI = !ctx.low;
    stair
      .cyl('#ecebe6', SC[0], 0, SC[1], 0.17, Y2 + 1.05, 0.17, 16)
      .ball('#ecebe6', SC[0], Y2 + 1.05, SC[1], [0.17, 0.06, 0.17])
      .cyl('#c9cbc6', SC[0], 0.03, SC[1], 0.26, 0.025, 0.26, 20);
    for (let i = 0; i < step; i++) {
      const a = a0 + (i / step) * turn,
        b = a + (turn / step) * 1.12,
        y = ((i + 1) / step) * Y2,
        m = (a + b) / 2;
      stair
        .surface('metal')
        .add(wedge(a, b, 0.12, R1 - 0.03, 0.045), '#5d6466', SC[0], y - 0.05, SC[1])
        .surface()
        .add(wedge(a, a + 0.03, 0.5, R1 - 0.04, 0.05), COL.yellow, SC[0], y - 0.045, SC[1]);
      if (HI) {
        const p = pt(m, 0.15),
          q = pt(m, R1 - 0.06);
        stair.bar('#4d5456', new T.Vector3(p[0], y - 0.085, p[1]), new T.Vector3(q[0], y - 0.06, q[1]), 0.028, 10, 0.014);
        for (const e of [0.12, 0.2]) {
          const u = pt(a + e * 0.45, 0.62),
            v = pt(a + e * 0.32, R1 - 0.12);
          stair.bar('#3b4042', new T.Vector3(u[0], y + 0.0005, u[1]), new T.Vector3(v[0], y + 0.0005, v[1]), 0.004, 5);
        }
      }
    }
    const spiral = (h, n, t0 = 0, t1 = 1) =>
        Array.from({ length: n + 1 }, (_, i) => {
          const t = t0 + ((t1 - t0) * i) / n,
            [x, z] = pt(a0 + t * turn, R1);
          return new T.Vector3(x, t * Y2 + h, z);
        }),
      NS = HI ? 60 : 30,
      o = { seg: HI ? 14 : 5, steps: HI ? 170 : 44 };
    stair.tube('#2f3437', [new T.Vector3(...((q) => [q[0], 0.92, q[1]])(pt(a0 - 0.045, R1))), ...spiral(1.02, NS)], 0.024, o);
    for (const h of [0.24, 0.43, 0.62, 0.81])
      if (HI || h === 0.43 || h === 0.81) stair.tube('#aeb4b6', spiral(h, NS), 0.0085, { seg: HI ? 8 : 4, steps: HI ? 130 : 40 });
    for (let i = 0; i <= step; i++) {
      if (!HI && i % 2) continue;
      const t = Math.min(1, (i + 0.15) / step),
        [x, z] = pt(a0 + t * turn, R1),
        y = t * Y2;
      stair.cyl('#aeb4b6', x, y - 0.02, z, 0.014, 1.04, 0.014, 6);
      if (HI) stair.cyl('#8f9699', x, y + 0.13, z, 0.024, 0.025, 0.02, 14).ball('#8f9699', x, y + 1.0, z, 0.018);
    }
    {
      // the white string: one clean ribbon
      const n = 72,
        pos = [],
        S2 = (i, r, h) => {
          const a = a0 + (i / n) * turn;
          return [SC[0] + Math.cos(a) * r, Math.max(0.02, (i / n) * Y2 + h), SC[1] + Math.sin(a) * r];
        },
        q4 = (a, b, c2, d) => pos.push(...a, ...b, ...c2, ...a, ...c2, ...d);
      for (let i = 0; i < n; i++) {
        const [o, u] = [R1 + 0.03, R1 - 0.03];
        q4(S2(i + 1, o, -0.16), S2(i, o, -0.16), S2(i, o, 0.14), S2(i + 1, o, 0.14));
        q4(S2(i, u, -0.16), S2(i + 1, u, -0.16), S2(i + 1, u, 0.14), S2(i, u, 0.14));
        q4(S2(i + 1, o, 0.14), S2(i, o, 0.14), S2(i, u, 0.14), S2(i + 1, u, 0.14));
        q4(S2(i, o, -0.16), S2(i + 1, o, -0.16), S2(i + 1, u, -0.16), S2(i, u, -0.16));
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.computeVertexNormals();
      stair.add(g, '#ecebe6');
    }
    stair.add(wedge(land[0], land[1], 0.12, Rh, 0.1), '#5d6466', SC[0], Y2 - 0.1, SC[1]);
  }
  await breath();
  const wy = (p, y) => {
    const [X, Z] = W(...p);
    return [X, y, Z];
  };
  {
    const n = 20;
    for (let i = 0; i < n; i++) {
      const e = 0.05,
        u = i / n - e / 2,
        v = (i + 1) / n + e / 2,
        h = (t) => Math.min(Y2, Math.max(0, t * Y2)),
        a = a0 + u * turn,
        b = a0 + v * turn;
      ctx.ramp(wy(pt(a, 1.2), h(u)), wy(pt(b, 1.2), h(v)), 1.7);
      const m = a0 + ((i + 0.5) / n) * turn,
        y = ((i + 0.5) / n) * Y2,
        [X, Z] = W(...pt(m, R1 + 0.02));
      ctx.rbox(X, Z, 0.84, 0.1, r0 - m - PI / 2, y - 0.3, y + 1.05);
    }
    const [X, Z] = W(...SC);
    ctx.disc(X, Z, 0.22, 0, Y2 + 1.1);
    ctx.wall(...W(...pt(0, 0.3)), ...W(...pt(0, R1)), 0.1, 0, 1.3, false); // nobody walks under the low steps
    for (let i = 0; i < 16; i++) {
      const a = land[1] + ((i + 0.5) / 16) * (2 * PI - 0.86),
        l = pt(a, Rh + 0.06),
        [x, z] = W(...l),
        L = ((2 * PI - 0.86) / 16) * (Rh + 0.06) + 0.04;
      ctx.rbox(x, z, L, 0.09, r0 - a - PI / 2, Y2, Y2 + 1.1);
      U.B.box('#c5cacb', l[0], 0, l[1], L, 0.1, 0.05, -a - PI / 2);
      U.G.box('#fff', l[0], 0.12, l[1], L, 0.78, 0.015, -a - PI / 2);
      U.B.box('#2f3437', l[0], 1.02, l[1], L, 0.045, 0.05, -a - PI / 2);
      const q = pt(land[1] + (i / 16) * (2 * PI - 0.86), Rh + 0.06);
      U.B.cyl('#aeb4b6', q[0], 0, q[1], 0.018, 1.03, 0.018, 5);
    }
    ctx.wall(...W(...pt(land[1], 0.3)), ...W(...pt(land[1], Rh)), 0.08, Y2, Y2 + 1.1, false);
    const e1 = pt(land[1], 0.3),
      e2 = pt(land[1], Rh),
      v = (p, y) => new T.Vector3(p[0], y, p[1]);
    for (const y of [0.35, 0.68, 1.03]) U.B.bar(y > 1 ? '#2f3437' : '#aeb4b6', v(e1, y), v(e2, y), y > 1 ? 0.024 : 0.009);
  }
  await breath();
  // the hole in the floor above: a round one without the landing. Floors that lie over it get the same hole
  const hole = [SC, ...Array.from({ length: 19 }, (_, i) => pt(land[1] + (i / 18) * (2 * PI - 0.86), Rh - 0.02))],
    holeW = hole.map((p) => W(...p)),
    cut = (p) => [...p, p[0], ...holeW, holeW[0]];
  for (const f of ctx.floors) if (Math.abs(f.y - Y2) < 0.3 && PLAN.inside(f.poly, ...W(SC[0] - 1.4, SC[1] + 0.3))) f.poly = cut(f.poly);
  carve(T, ctx.scene, holeW, Y2 - 1.2, Y2 + 0.12);
  ctx.floor(poly, 0, { ceil: 3.2, name: 'Fab Lab' });
  ctx.floor(cut(poly), Y2, { ceil: Y2 + 3.2, name: 'Fab Lab level 2' });
  const shape = (p, holes = [], flip = 1) => {
      const S = new T.Shape(p.map(([x, z]) => new T.Vector2(x, z * flip)));
      for (const h of holes) S.holes.push(new T.Path(h.map(([x, z]) => new T.Vector2(x, z * flip))));
      return S;
    },
    circle = Array.from({ length: 26 }, (_, i) => pt((i / 26) * 2 * PI, Rh));
  const sheet = (S) => {
    const g = new T.ShapeGeometry(S);
    g.rotateX(-PI / 2);
    return g;
  };
  G.F.add(sheet(shape(P2, [], -1)), COL.floor, 0, 0.038, 0);
  U.F.add(sheet(shape(P2, [hole.slice(1).concat([SC])], -1)), COL.floor, 0, 0.02, 0);

  // ================================================================ LEVEL 1
  const H1 = 4.15;
  G.ceiling(
    shape(P2, [circle]),
    H1,
    [
      [-13.4, 1.7, 3.2, 1],
      [-16.6, 1.7, 3.2, 1],
      [-20.6, 1.9, 3.2, 1],
      [-24, 1.9, 3.2, 1],
      [-27.4, 1.9, 3.2, 1],
      [-30.8, 1.9, 3.2, 1],
      [-34.2, 1.9, 3.2, 1],
    ],
    (z) => {
      const q = xr(z);
      return z > -19 ? [18.2, 52.8] : q;
    },
  );
  await breath();
  const bay = (K2, x, z, w = 2.4) => K2.L.box('#fff', x, 3.42, z, w, 0.05, 0.34) && K2.B.box('#8d9395', x, 3.47, z, w + 0.1, 0.1, 0.44);
  for (const x of [21, 28.5, 36, 43.5, 51]) for (const z of [-3.6, -7.8]) bay(G, x, z);
  for (const [x, z] of [
    [4, -4],
    [8.6, -3],
    [3, -9],
    [9, -13],
    [60, -4],
    [60, -10],
    [15, -4],
  ])
    bay(G, x, z);
  for (const t of [5, 11, 17, 23, 29]) {
    const [x, z] = west(t, 2.2);
    bay(G, x, z, 1.8);
  }
  for (const [z, r] of [
    [-1.6, 0.16],
    [-11, 0.3],
    [-6.2, 0.22],
  ]) {
    G.B.add(new T.CylinderGeometry(r, r, 38, 10), '#34383a', 38, 3.85, z, 0, 0, PI / 2);
  }
  for (let x = 20; x < 60; x += 5) G.B.box('#2a2d2f', x, 3.95, -6, 0.14, 0.2, 11);
  // outer walls
  G.glazing(
    F,
    E1,
    [
      [7.05, 10.75],
      [19.95, 24.65],
    ],
    { h: H1 },
  );
  await breath();
  G.glazing(A, F, [], { h: H1 });
  const DE = dist(D, E1),
    CD = dist(C, D),
    BC = dist(B, C),
    north = [
      ['shut', CD * 0.62, CD * 0.62 + 1.8],
      ['win', 6, 9],
      ['win', 12, 15],
      ['win', 18, 21],
    ];
  G.wall(D, E1, [['shut', DE / 2 - 0.9, DE / 2 + 0.9]], { h: H1 });
  G.wall(C, D, north, { h: H1 });
  G.wall(B, C, [['shut', BC / 2 - 0.9, BC / 2 + 0.9]], { h: H1 });
  G.wall(
    A,
    B,
    [
      ['win', 2, 5],
      ['win', 8.6, 11.2],
      ['door', 13.4, 16.4],
      ['win', 19.4, 22],
      ['win', 29, 32],
    ],
    { h: H1 },
  );
  await breath();
  // inner walls: wood workshop and CNC room between the hall and the corridor
  const zS = -12,
    zN = -19.2;
  const south1 = G.wall(
    [18, zS],
    [53, zS],
    [
      ['win', 1.3, 3.7],
      ['win', 4.1, 6.5],
      ['win', 8.6, 11],
      ['door', 12.2, 15],
      ['win', 17.4, 19.8],
      ['win', 20.4, 23],
      ['door', 26.6, 29.4],
      ['win', 30.4, 33],
    ],
    { h: H1 },
  );
  G.wall(
    [18, zN],
    [53, zN],
    [
      ['win', 2, 5],
      ['door', 9.2, 11.8],
      ['win', 12.6, 15],
      ['win', 19, 23.6],
      ['door', 30.6, 33.2],
    ],
    { h: H1 },
  );
  await breath();
  G.wall([18, zN], [18, zS], [['win', 2, 5]], { h: H1 });
  G.wall([53, zN], [53, zS], [], { h: H1 });
  G.wall([34.3, zN], [34.3, zS], [['win', 1.6, 5.4]], { h: H1 });
  for (const [x, z] of [
    [16.5, -1.2],
    [25.3, -1.2],
    [34.2, -1.2],
    [43.2, -1.2],
    [53.1, -1.2],
    [62, -1.4],
    [5.7, -1.1],
    [-3.1, -1.2],
  ]) {
    G.column(x, z, 0.44);
    U.column(x, z, 0.44);
  }
  for (const [x, z, n] of [
    [25.4, -12],
    [34.2, -12],
    [43.2, -12],
    [53, -12],
    [25.4, -19.2],
    [34.3, -19.2],
    [43.2, -19.2],
    [53.1, -19.2],
    [10.5, -8.1, 0.6],
    [15, -15, 0.3],
    [-5.3, -8.5, 1.2],
    [4.2, -22.4, 1.2],
    [8.9, -29.4],
    [9.1, -19.1, 0.6],
    [4.4, -12.1, 0.8],
    [-0.3, -5.2],
    [-0.6, -15.5, 1.2],
    [19.9, -22],
    [29.5, -25.6, 0.4],
    [40.2, -27.9, 0.2],
    [34, -32],
    [46.3, -23.7],
    [18.5, -32.9],
    [13.8, -26.1, 1],
  ]) {
    G.column(x, z, 0.52, n);
    U.column(x, z, 0.52, n);
  }
  await breath();
  // --- entry: mat, counter, lockers, goggles
  G.Q.add('welcome', 8.7, 0.05, -1.1, 2.2, 0.8, 0, -PI / 2);
  {
    const p = G.at(3.2, -7.2);
    p.box('#f0f0ec', 0, 0, 0.3, 4, 1, 0.08)
      .box(COL.purple, 0, 0.1, 0.345, 4, 0.5, 0.015)
      .box('#c9a26b', 0, 1.02, 0.05, 4.1, 0.05, 0.75)
      .box('#e2e3df', 0, 0.72, -0.35, 3.9, 0.04, 0.6)
      .box('#f0f0ec', -1.98, 0, 0, 0.06, 1.02, 0.7)
      .box('#f0f0ec', 1.98, 0, 0, 0.06, 1.02, 0.7);
    p.solid(0, -0.05, 4.1, 0.95, 1.1);
    p.pic('signin', 1.2, 0.36, 0.356, 1.5, 0.34).pic('a4a', -1.2, 0.38, 0.356, 0.3, 0.42);
    p.box('#2b2d2f', 1.3, 1.07, 0.1, 0.12, 0.12, 0.12)
      .box('#1b1d1f', 1.3, 1.14, 0.12, 0.36, 0.26, 0.02, 0, -0.35)
      .pic('tablet', 1.3, 1.27, 0.137, 0.33, 0.235, 0, -0.35);
    p.cyl('#2f6db4', 0.3, 1.07, 0.1, 0.05, 0.13)
      .box('#fff', -0.5, 1.07, 0.1, 0.3, 0.03, 0.22)
      .box('#2b2d2f', -0.6, 0.76, -0.35, 0.05, 0.3, 0.05)
      .box('#1b1d1f', -0.6, 1, -0.33, 0.55, 0.34, 0.03)
      .pic('code', -0.6, 1.17, -0.35, 0.52, 0.3, PI);
    chairsG.push([2.7, -8.3, 0]);
    G.wall([0.4, -10.3], [6, -10.3], [], { h: H1 });
    const w = G.at(3.2, -10.2);
    w.pic('peg', -1.2, 1.75, 0.03, 2.4, 1.1).pic('peg', 1.3, 1.75, 0.03, 2.4, 1.1);
    K.cabinet(G.at(1.2, -9.9));
    K.cabinet(G.at(2, -9.9), COL.blue);
    K.cabinet(G.at(5, -9.9), COL.red);
    w.box('#c9a26b', 0, 2.42, 0.16, 5, 0.04, 0.3);
    for (let i = 0; i < 9; i++) w.box(['#2f6db4', '#d9b23a', '#c2352b', '#e6e6e0'][i % 4], -2.2 + i * 0.54, 2.46, 0.16, 0.36, 0.2, 0.26);
  }
  await breath();
  {
    const [x, z] = lerp(A, F, 0.52),
      r = Math.atan2(-(F[1] - A[1]), F[0] - A[0]) + PI,
      p = G.at(x, z, r).sub(0, 0.42);
    for (let i = 0; i < 9; i++) {
      p.box(i % 2 ? '#d9dcdb' : '#cfd3d3', (i - 4) * 0.42, 0.08, 0, 0.41, 0.88, 0.48);
      if (i !== 4) p.box(i % 2 ? '#cfd3d3' : '#d9dcdb', (i - 4) * 0.42, 0.97, 0, 0.41, 0.88, 0.48);
      for (const y of i === 4 ? [0.55] : [0.55, 1.45])
        p.box('#4a5053', (i - 4) * 0.42 + 0.14, y, 0.245, 0.03, 0.09, 0.01).box(
          '#8b9092',
          (i - 4) * 0.42 - 0.04,
          y + 0.3,
          0.242,
          0.18,
          0.012,
          0.005,
        );
    }
    p.box('#2b2d2f', 0, 0, 0, 3.7, 0.08, 0.44);
    p.solid(0, 0, 3.8, 0.5, 1.9);
    const b = p.sub(0, 1.3);
    b.box('#c9a26b', 0, 0.42, 0, 2, 0.05, 0.36).box('#6d7376', -0.8, 0, 0, 0.05, 0.42, 0.3).box('#6d7376', 0.8, 0, 0, 0.05, 0.42, 0.3);
    b.solid(0, 0, 2, 0.4, 0.5);
    for (let i = 0; i < 4; i++)
      for (const q of [-0.06, 0.06])
        b.box(['#2b2d2f', '#7a4a2f', '#3f5f8c', '#2b2d2f'][i], -0.7 + i * 0.42 + q, 0.02, 0.02, 0.09, 0.1, 0.27);
    G.locker = { p, r };
  }
  await breath();
  const gogAt = [];
  {
    const p = G.at(12, -3.5, -PI / 2);
    p.box(COL.wall, 0, 0.06, -0.06, 3.1, 2.3, 0.08);
    for (const e of [-1.5, 1.5]) p.box('#9ba1a3', e, 0, -0.06, 0.07, 2.4, 0.5);
    p.solid(0, -0.06, 3.1, 0.2, 2.4);
    p.pic('eye', -1.2, 2, 0, 0.34, 0.44)
      .pic('ear', -0.8, 2, 0, 0.34, 0.44)
      .pic('shoe', -0.4, 2, 0, 0.34, 0.44)
      .pic('noslip', 0, 2, 0, 0.34, 0.44)
      .pic('nofood', 0.4, 2, 0, 0.34, 0.44)
      .pic('a4b', 0.85, 2, 0, 0.3, 0.42)
      .pic('codes', 1.1, 1.3, 0, 0.62, 0.46);
    for (const y of [0.85, 1.12, 1.39]) {
      p.box('#c9a26b', -0.55, y, 0.09, 1.6, 0.025, 0.2);
      for (let i = 0; i < 6; i++) {
        const [x, z] = p.P(-1.22 + i * 0.26, 0.1);
        gogAt.push([x, y + 0.03, z]);
      }
    }
    for (let i = 0; i < 4; i++) p.box(['#34468f', '#2b2d2f', '#34468f', '#6b4a35'][i], 0.55 + i * 0.22, 0.25, 0.05, 0.17, 0.72, 0.05); // aprons
    // training kiosk on its trolley
    const k = G.at(12.9, -1.3, -PI / 2 + 0.3);
    k.box('#1f2123', 0, 0.04, 0, 0.6, 0.05, 0.08)
      .box('#1f2123', 0, 0.04, 0, 0.08, 0.05, 0.6)
      .cyl('#1f2123', 0, 0.05, 0, 0.03, 0.95)
      .box('#1f2123', 0, 0.95, 0.1, 0.55, 0.03, 0.4)
      .box('#111', 0, 1.1, -0.04, 0.5, 0.34, 0.03)
      .pic('tablet', 0, 1.27, -0.02, 0.47, 0.31);
    k.solid(0, 0, 0.6, 0.6, 1.3);
  }
  await breath();
  // --- metal bay along the west wall, benches with station signs
  const wp = (t, d, r = 0) => G.at(...west(t, d), wr + r),
    hang = (p, id, w = 1.6) => {
      p.pic(id, 0, 2.78, 0.02, w, w * 0.22)
        .pic(id, 0, 2.78, -0.02, w, w * 0.22, PI)
        .cyl('#6d7376', -w * 0.4, 2.95, 0, 0.008, 1, 0.008, 4)
        .cyl('#6d7376', w * 0.4, 2.95, 0, 0.008, 1, 0.008, 4);
    };
  K.lathe(wp(3.6, 0.95), { bare: true });
  K.mill(wp(6.6, 0.95));
  K.drill(K.bench(wp(10.2, 0.85), 2, { stn: 1, paper: 'a4a' }), -0.55);
  K.vice(wp(10.2, 0.85), 0.5, 0.1);
  K.sander(K.bench(wp(18.7, 0.85), 2, { stn: 2 }), 0.1);
  K.drill(K.bench(wp(21.8, 0.85), 2, { stn: 3, paper: 'a4b' }), 0.5);
  K.vice(wp(21.8, 0.85), -0.5, 0.1);
  K.bandsaw(wp(28.5, 0.9), 1, '#9fb4a8');
  {
    const p = wp(32, 1.6);
    for (const e of [-1.4, 1.4]) p.box('#4a4f52', e, 0, 1.2, 0.05, 2, 0.05).box('#4a4f52', e, 1.95, 0, 0.05, 0.05, 2.4);
    for (let i = 0; i < 9; i++) p.box(i % 2 ? '#a3231b' : '#b92d22', -1.32 + i * 0.33, 0.25, 1.2 + (i % 2) * 0.04, 0.34, 1.7, 0.02);
    p.solid(0, 1.2, 2.9, 0.12, 2);
    p.box('#6d7376', 0, 0.78, -0.6, 1.6, 0.05, 0.8);
    p.solid(0, -0.6, 1.6, 0.8, 0.9)
      .pic('hand', 0.9, 1.45, 1.26, 0.3, 0.39)
      .pic('eye', -0.9, 1.45, 1.26, 0.3, 0.39)
      .cyl('#2f7a4f', 1, 0, 0.2, 0.12, 1.3)
      .cyl('#3b3f41', 0.7, 0, 0.2, 0.12, 1.3);
  }
  hang(wp(9.6, 2.4), 'mach');
  K.cabinet(wp(12.4, 0.5), COL.red);
  K.cabinet(wp(24, 0.5), COL.blue);
  for (const [t, id] of [
    [6, 'eye'],
    [6.45, 'hand'],
    [12.4, 'eye'],
    [12.8, 'ear'],
    [17, 'hand'],
    [17.45, 'shoe'],
    [27, 'nofood'],
    [25, 'a4a'],
  ])
    wp(t, 0.11).pic(id, 0, 2, 0, 0.36, 0.46);
  await breath();
  wp(25.8, 0.11)
    .pic('hose', 0, 1.5, 0, 0.7, 0.27)
    .rod(COL.red, 0, 1, 0.12, 0.3, 0.16, 'z', 18)
    .rod('#f0f0ec', 0, 1, 0.21, 0.1, 0.02, 'z', 12);
  G.tape([west(2.2, 2.35), west(12.9, 2.35), west(12.9, 0.3)]);
  G.tape([west(16.9, 0.3), west(16.9, 2.35), west(30, 2.35)]);
  G.tape([
    [17.4, -9.6],
    [52.4, -9.6],
  ]);
  G.tape([
    [17.4, -9.6],
    [17.4, -2.2],
  ]);
  G.tape([
    [18.6, -19.75],
    [52.4, -19.75],
  ]);
  G.tape([
    [21, -22.3],
    [52, -22.3],
  ]);
  // --- hall: assembly tables, gantry crane, water jet
  {
    for (const z of [-2.05, -9.95]) {
      G.B.box(COL.yellow, 35, 3.28, z, 35, 0.2, 0.12);
      for (const x of [18, 29, 40.6, 52]) (G.B.box(COL.yellow, x, 0, z, 0.14, 3.3, 0.14), ctx.rbox(...W(x, z), 0.2, 0.2, r0, 0, 3));
    }
    G.B.box(COL.yellow, 41.4, 3.44, -6, 0.26, 0.26, 8.3);
    G.B.box('#c2352b', 41.4, 3.2, -4.6, 0.4, 0.28, 0.5);
    G.B.cyl('#2b2d2f', 41.4, 2.35, -4.6, 0.012, 0.9, 0.012, 4);
    G.B.box('#e0a52c', 41.4, 2.18, -4.6, 0.12, 0.2, 0.08);
    G.at(41.4, -6, PI / 2).pic('a4c', 0, 3.55, 0.14, 0.3, 0.2);
    [
      [21.4, -4.6],
      [21.4, -7.6],
      [27.2, -6],
      [32.4, -6],
    ].forEach(([x, z], i) => {
      const p = K.table(G.at(x, z), 2.6, 1.2, i % 2 ? '#d9d8d0' : '#cfb184');
      for (const [a, b, r] of [
        [-0.7, 0.95, PI],
        [0.6, 0.95, PI],
        [0, -0.95, 0],
      ])
        if (i !== 1 || b > 0) chairsG.push([x + a, z + b, r + (i - 1) * 0.25]);
      if (i === 0) {
        p.box('#cdb98f', 0.2, 0.86, 0, 0.9, 0.03, 0.8);
        for (let k = 0; k < 6; k++)
          p.box(
            ['#f1ede3', '#e2d3b0', '#efe7d6'][k % 3],
            0.2 + Math.sin(k * 2) * 0.09,
            0.89 + k * 0.07,
            Math.cos(k * 1.7) * 0.07,
            0.42 - k * 0.03,
            0.055,
            0.36 - k * 0.02,
          );
        p.box('#2f7a5b', -0.75, 0.86, 0.1, 0.6, 0.006, 0.44).box('#c9ced0', -0.75, 0.87, 0.1, 0.5, 0.006, 0.04, 0.4);
      }
      if (i === 1) {
        p.box('#efe9dc', 0, 0.86, 0, 1.4, 0.05, 0.7).cyl('#c2352b', 0.9, 0.86, 0.3, 0.05, 0.16).cyl('#e6e6e0', 1.05, 0.86, 0.1, 0.045, 0.2);
        for (let k = 0; k < 7; k++) p.box('#c9a26b', -0.6 + k * 0.2, 0.91, 0, 0.03, 0.34 - Math.abs(k - 3) * 0.06, 0.6);
      }
      if (i === 2) {
        for (let k = 0; k < 5; k++) p.box('#b98f56', -0.8 + k * 0.12, 0.86 + k * 0.045, 0, 1.6, 0.04, 0.08, k * 0.35);
        p.box('#e0a52c', 0.9, 0.86, 0.3, 0.2, 0.2, 0.08).box('#2b2d2f', 0.9, 0.86, 0.3, 0.07, 0.2, 0.07);
      }
      if (i === 3) {
        K.laptop(p, -0.6, 0.86, 0.1, PI);
        p.box('#fdfdfb', 0.4, 0.86, 0.1, 0.84, 0.004, 0.59)
          .box('#6fae94', 0.5, 0.865, 0.1, 0.3, 0.003, 0.2)
          .cyl('#e6e6e0', -0.1, 0.86, -0.3, 0.035, 0.1);
      }
    });
    hang(G.at(27, -9.4), 'asm', 2.4);
    hang(G.at(48.6, -9.5), 'jet', 2.4);
    const p = G.at(48.6, -5.6);
    p.box('#4d6f8f', 0, 0, 0, 3.4, 0.82, 2.3)
      .box('#3a556e', 0, 0.82, 1.1, 3.4, 0.12, 0.1)
      .box('#3a556e', 0, 0.82, -1.1, 3.4, 0.12, 0.1)
      .box('#3a556e', 1.65, 0.82, 0, 0.1, 0.12, 2.3)
      .box('#3a556e', -1.65, 0.82, 0, 0.1, 0.12, 2.3)
      .box('#6f8f97', 0, 0.8, 0, 3.2, 0.03, 2.1);
    for (let k = 0; k < 15; k++) p.box('#8d989c', -1.5 + k * 0.215, 0.82, 0, 0.025, 0.05, 2.1);
    p.box('#c4cbd0', -0.3, 0.87, 0.1, 1.5, 0.015, 1.1)
      .box('#d5d9d9', 0, 1.25, -1.35, 3.7, 0.2, 0.22)
      .box('#d5d9d9', -1.7, 0, -1.35, 0.2, 1.25, 0.2)
      .box('#d5d9d9', 1.7, 0, -1.35, 0.2, 1.25, 0.2)
      .box('#1f2123', 2.35, 0, 0.9, 0.5, 1.05, 0.4)
      .box('#1b1d1f', 2.35, 1.05, 0.9, 0.5, 0.36, 0.06, 0, -0.2)
      .pic('panel', 2.35, 1.24, 0.945, 0.44, 0.3, 0, -0.2)
      .pic('hand', -1.1, 0.5, 1.155, 0.3, 0.39)
      .pic('eye', -0.75, 0.5, 1.155, 0.3, 0.39)
      .hose(
        '#2b2d2f',
        [
          [0, 1.45, -1.3],
          [0.5, 2.05, -1.35],
          [1.4, 2.1, -1.5],
          [2, 1.2, -1.6],
          [2.2, 0.4, -1.3],
        ],
        0.04,
      );
    p.solid(0, -0.1, 3.7, 2.6, 1.4);
    p.solid(2.35, 0.9, 0.5, 0.45, 1.4);
    G.jet = [
      GM.add('#e6e8e8', 48.6, 1.35, -5.6, 0.16, 0.16, 2.5),
      GM.add('#c2352b', 48.6, 1.05, -5.6, 0.12, 0.36, 0.16),
      GM.add('#eaf6ff', 48.6, 0.9, -5.6, 0.02, 0.0, 0.02),
    ];
    K.cabinet(G.at(19.6, -11.55), COL.red);
    K.cabinet(G.at(20.5, -11.55), COL.blue);
    K.cabinet(G.at(35.4, -11.55), COL.purple, 0.9, 1.1);
    south1
      .pic('wash', 11.7, 2.6, 0.11, 0.24, 0.31)
      .pic('wood', 13.6, 2.66, 0.12, 2, 0.36)
      .pic('cnc', 28, 2.66, 0.12, 1.6, 0.38)
      .pic('v1', 11.7, 1.6, 0.11, 0.22, 1.1)
      .pic('v2', 26.1, 1.6, 0.11, 0.22, 1.1)
      .pic('ear', 7, 2.6, 0.11, 0.3, 0.39)
      .pic('eye', 11.4, 2.6, 0.11, 0.3, 0.39);
    G.B.box('#2b2d2f', 31.6 - 3.4, 0, -11.6, 0.4, 0.6, 0.36);
  }
  await breath();
  // --- wood workshop
  {
    K.tablesaw(G.at(23.6, -15.2));
    K.bandsaw(G.at(19.4, -17.7, 0.2), 1, '#dfe3de', { bare: true });
    K.bandsaw(G.at(29.2 + 3.7, -13.6, -PI / 2), 0.8, '#e6e0cf');
    const b = K.bench(G.at(22.6, -18.4), 2.6, { stn: 4 });
    K.sander(b, -0.65, 0, { bare: true });
    K.sander(b, 0.75);
    const m = K.table(G.at(19, -13.7, PI / 2), 1.8, 0.8, '#c9a26b');
    m.box('#2f6db4', 0, 0.86, -0.05, 0.5, 0.1, 0.4)
      .rod('#c9ced0', 0.05, 1.1, -0.1, 0.15, 0.02, 'x', 16)
      .box('#2b2d2f', 0.1, 1.05, -0.12, 0.14, 0.2, 0.24);
    G.at(18, zS).box(COL.mdf, 9.7, 0, -0.4, 1.3, 1.2, 0.03, 0, -0.18).box(COL.ply, 9.8, 0, -0.5, 1.2, 1.1, 0.02, 0, -0.18);
    G.B.add(new T.CylinderGeometry(0.16, 0.16, 14.4, 12), '#c3c9cb', 25.8, 2.98, -16.9, 0, 0, PI / 2);
    for (const [x, z, y] of [
      [18.75, -18.35, 0.42],
      [21.6, -18.93, 0.95],
      [23.1, -18.93, 0.95],
      [23.6, -15.24, 1.02],
      [31.8, -14, 1],
    ]) {
      G.B.bar('#c3c9cb', new T.Vector3(x, 2.98, -16.9), new T.Vector3(x, 2.5, z), 0.075, 8);
      G.B.cyl('#c3c9cb', x, y, z, 0.07, 1.45, 0.07, 8);
      G.B.box('#2f6db4', x, 2.1, z, 0.18, 0.05, 0.18);
    }
    const d = G.at(32.9, -17.3);
    d.cyl('#2f6db4', 0, 0.5, 0, 0.36, 1, 0.36, 16)
      .cyl('#e6e6de', 0, 1.5, 0, 0.36, 1, 0.3, 16)
      .cyl('#c9b48a', 0, 0.05, 0, 0.33, 0.5, 0.34, 16)
      .box('#2b2d2f', 0, 0, 0, 0.8, 0.06, 0.8)
      .cyl('#c3c9cb', 0, 2.4, 0, 0.12, 0.6);
    d.solid(0, 0, 0.8, 0.8, 2.5);
  }
  await breath();
  // --- CNC room
  {
    const p = G.at(39.6, -15.7);
    p.box('#d5d9d9', 0, 0, 0, 3.2, 0.7, 1.9)
      .box('#3a4042', 0, 0, 0, 3, 0.12, 1.7)
      .box('#8f9699', 0, 0.7, 0, 3.1, 0.06, 1.8)
      .box(COL.ply, -0.2, 0.76, 0, 2.4, 0.02, 1.25);
    for (const e of [-1, 1]) p.box('#5a4ba6', 0, 0.76, e * 0.88, 3.1, 0.1, 0.08);
    p.solid(0, 0, 3.3, 2, 0.78);
    p.box('#d5d9d9', 2.4, 0, -1.6, 0.8, 1.9, 0.6);
    p.solid(2.4, -1.6, 0.8, 0.6, 2);
    const t = K.table(G.at(49.4, -14.2), 2.6, 1, '#d9d8d0');
    K.laptop(t, -0.5, 0.86, 0, PI, 'cad');
    t.box('#d9c79a', 0.6, 0.86, 0, 0.7, 0.12, 0.6)
      .box('#cbb688', 0.6, 0.98, 0, 0.5, 0.08, 0.42)
      .box('#bda676', 0.6, 1.06, 0, 0.3, 0.06, 0.24);
    chairsG.push([48.9, -13.2, PI]);
    G.at(53, -16.5, -PI / 2)
      .pic('a4a', -0.6, 1.7, 0.1, 0.3, 0.42)
      .pic('poster', 0.2, 1.8, 0.1, 1, 0.66)
      .pic('eye', 1.1, 1.8, 0.1, 0.34, 0.44);
    K.rack(G.at(35, -16.8, PI / 2), 1.8, 0.5)
      .box(COL.ply, 0, 0.2, 0, 1.2, 0.2, 0.4)
      .box('#cfd6d8', 0.2, 0.9, 0, 0.9, 0.12, 0.4)
      .box('#2f6db4', -0.3, 1.6, 0, 0.5, 0.2, 0.36);
  }
  await breath();
  // --- materials, offcuts, student projects behind the corridor
  {
    hang(G.at(24, -23.4), 'mat', 2);
    const cols = [
      COL.mdf,
      COL.mdf,
      COL.ply,
      '#d8b98a',
      '#e9e5da',
      '#bfe0e6',
      '#e0584a',
      '#3f7fd0',
      '#f0b840',
      '#1f2224',
      '#cfe6d2',
      COL.mdf,
    ];
    for (const zz of [-24.9, -27.6]) {
      const p = G.at(24, zz);
      p.box('#3a4042', 0, 0, 0, 5.2, 0.12, 1.1)
        .box('#3a4042', 0, 2.05, -0.5, 5.2, 0.06, 0.06)
        .box('#3a4042', 0, 1.1, -0.5, 5.2, 0.06, 0.06);
      for (let i = 0; i <= 6; i++)
        p.box('#5a4ba6', -2.6 + i * 0.866, 0, -0.5, 0.06, 2.1, 0.06).box('#5a4ba6', -2.6 + i * 0.866, 0.12, 0, 0.05, 0.9, 1.05);
      for (let i = 0; i < 6; i++)
        for (let k = 0; k < 6; k++)
          p.box(
            cols[(i * 2 + (k > 2 ? 1 : 0) + (zz < -26 ? 3 : 0)) % 12],
            -2.44 + i * 0.866 + k * 0.095,
            0.12,
            -0.04 - (k % 2) * 0.03,
            0.022,
            1.15 + ((i * 7 + k * 5) % 6) * 0.12,
            0.95,
            0,
            0,
            0.03,
          );
      p.solid(0, 0, 5.3, 1.1, 2.1);
    }
    const o = G.at(32.4, -23.7);
    o.box('#3a4042', 0, 0.1, 0, 1.6, 0.7, 0.05)
      .box('#3a4042', 0, 0.1, -0.95, 1.6, 0.7, 0.05)
      .box('#3a4042', -0.8, 0.1, -0.48, 0.05, 0.7, 1)
      .box('#3a4042', 0.8, 0.1, -0.48, 0.05, 0.7, 1)
      .box('#2b2d2f', 0, 0.1, -0.48, 1.6, 0.35, 0.95)
      .pic('off', 0, 0.48, 0.03, 1.2, 0.36);
    const tb = G.at(37.2, -23.9);
    for (let i = 0; i < 3; i++) {
      for (const e of [-1.6, 0, 1.6]) tb.box('#5a4ba6', e, 0.35 + i * 0.6, 0, 0.07, 0.07, 0.7);
      for (let k = 0; k < 5; k++)
        tb.box(
          ['#c9a26b', '#b98f56', '#d8b98a', '#9ea5a8'][(i + k) % 4],
          0.1 * k - 0.2,
          0.42 + i * 0.6,
          -0.26 + k * 0.13,
          3.6 - ((i * 3 + k * 5) % 7) * 0.2,
          0.08,
          0.1,
        );
    }
    for (const e of [-1.6, 0, 1.6]) tb.box('#5a4ba6', e, 0, -0.38, 0.09, 2, 0.09).box('#5a4ba6', e, 0, 0, 0.09, 0.08, 0.8);
    tb.solid(0, 0, 3.8, 0.85, 1.9);
    // pavilion of plywood ribs, a kart, old models on a shelf
    const v = G.at(24, -32.6, 0.3);
    for (let i = 0; i < 9; i++) {
      const n = 9,
        rr = 1.5 + Math.sin(i * 0.5) * 0.25;
      for (let k = 0; k < n; k++) {
        const a = ((k + 0.5) / n) * PI;
        v.box(
          i % 2 ? '#d8b98a' : COL.ply,
          Math.cos(a) * rr,
          Math.sin(a) * rr * 1.25 - 0.04,
          -1.4 + i * 0.35,
          0.09,
          rr * 0.47,
          0.03,
          0,
          0,
          a,
        );
      }
    }
    v.solid(-1.5, 0, 0.3, 3, 1.6);
    v.solid(1.5, 0, 0.3, 3, 1.6);
    v.pic('a4b', 1.62, 0.6, 1.45, 0.3, 0.42, 0.4);
    const k = G.at(37.4, -29.4, 0.5);
    k.box('#c2352b', 0, 0.22, 0, 0.8, 0.14, 2.1)
      .box('#e6e6e0', 0, 0.36, 0.7, 0.5, 0.2, 0.6)
      .box('#2b2d2f', 0, 0.36, -0.3, 0.5, 0.5, 0.08, 0, -0.2);
    for (const a of [-1, 1])
      for (const b of [-0.75, 0.75])
        k.rod('#1f2123', a * 0.52, 0.2, b, 0.2, 0.12, 'x', 14).rod('#c9ced0', a * 0.59, 0.2, b, 0.09, 0.02, 'x', 8);
    k.solid(0, 0, 1.2, 2.2, 0.9);
    for (let i = 0; i < 2; i++) {
      const q = lerp(B, C, i ? 0.8 : 0.2),
        r = Math.atan2(-(C[1] - B[1]), C[0] - B[0]),
        sh = K.rack(G.at(...q, r).sub(0, 0.5), 3, 0.6);
      for (let j = 0; j < 9; j++)
        sh.box(
          ['#f1ede3', '#d8bf95', '#e6e1d5', '#b9c9c2'][j % 4],
          -1.2 + (j % 3) * 1.1,
          [0.18, 0.88, 1.58][Math.floor(j / 3)],
          0,
          0.7 - (j % 2) * 0.2,
          0.16 + (j % 4) * 0.07,
          0.42,
        );
    }
  }
  await breath();
  // --- the open middle: a plywood canoe on trestles, a trolley, group work
  {
    const b = G.at(13.6, -19.4, 0.12);
    {
      const m = Build.at(...((q) => [q[0], 0.86, q[1]])(b.P(0, 0)), 0.12),
        n = ctx.low ? 16 : 56,
        hull = (o) => (u, v, q) => {
          const z = (u - 0.5) * 4.9,
            w = 0.43 * Math.sqrt(Math.max(0, 1 - (z / 2.45) ** 2)) + 0.004,
            a = (v - 0.5) * 2,
            rise = 0.12 * Math.abs(z / 2.45) ** 3;
          q.set((Math.sin(a * 1.35) / 0.976) * (w - o), rise + o + ((0.32 * (1 - Math.cos(a * 1.5))) / 0.93) * (1 + rise), z);
        };
      G.B.surface('timber')
        .sheet('#c99f63', m, n, ctx.low ? 8 : 22, hull(0), { both: true, kind: 5 })
        .sheet('#b98a50', m, n, ctx.low ? 8 : 22, hull(0.012), { both: true, kind: 5 });
      for (const e of [0, 1])
        G.B.tube(
          '#8a5f33',
          Array.from({ length: 25 }, (_, i) => {
            const q = new T.Vector3();
            hull(0)(i / 24, e, q);
            return q.applyMatrix4(m);
          }),
          0.017,
          { seg: ctx.low ? 4 : 10 },
        );
      for (const z of [-1.3, 0, 1.3]) b.rb('#8a5f33', 0, 1.13, z, 0.86 * Math.sqrt(1 - (z / 2.45) ** 2), 0.025, 0.12, 0.01);
      if (!ctx.low)
        for (let i = 1; i < 14; i++)
          G.B.tube(
            '#a5743f',
            Array.from({ length: 13 }, (_, k) => {
              const q = new T.Vector3();
              hull(0.018)(i / 14, k / 12, q);
              return q.applyMatrix4(m);
            }),
            0.007,
            { seg: 6 },
          );
      G.B.surface();
    }
    for (const z of [-1.2, 1.2]) {
      b.box('#c9a26b', 0, 0.78, z, 1.1, 0.07, 0.09);
      for (const e of [-1, 1]) for (const q of [-1, 1]) b.bar('#c9a26b', [e * 0.4, 0.8, z], [e * 0.5, 0, z + q * 0.3], 0.03, 4);
    }
    b.solid(0, 0, 1.2, 4.6, 1.2).pic('a4b', 0, 0.95, 2.45, 0.25, 0.35);
    const t = K.table(G.at(8.4, -15.4), 2.4, 1.1, '#cfb184');
    t.box('#f1ede3', -0.5, 0.86, 0, 0.6, 0.05, 0.6)
      .box('#d8bf95', -0.5, 0.91, 0, 0.34, 0.22, 0.3)
      .box('#f1ede3', -0.42, 1.13, 0.04, 0.24, 0.16, 0.2)
      .box('#2f7a5b', 0.6, 0.86, 0, 0.6, 0.006, 0.44)
      .box('#c2352b', 0.95, 0.87, 0.3, 0.05, 0.03, 0.2);
    chairsG.push([7.8, -14.4, PI], [9, -16.4, 0.2]);
    const t3 = K.table(G.at(3.4, -14.4, 0.9), 2.4, 1.1, '#d9d8d0');
    t3.box(COL.mdf, 0.3, 0.86, 0, 1, 0.012, 0.7)
      .box('#c2352b', -0.8, 0.86, 0.2, 0.3, 0.1, 0.16)
      .box('#2b2d2f', -0.7, 0.86, -0.25, 0.24, 0.06, 0.08, 0.5)
      .cyl('#f0f0ec', 0.95, 0.86, 0.3, 0.05, 0.2);
    for (let k = 0; k < 5; k++) t3.box('#efe7d6', 0.02 + k * 0.14, 0.872, 0, 0.012, 0.22 + (k % 3) * 0.07, 0.5);
    {
      const [a, b] = t3.P(0.2, 0.95);
      chairsG.push([a, b, 0.9 + PI]);
    }
    const pal = G.at(11.6, -26.4, 0.4);
    for (let k = 0; k < 5; k++) pal.box('#b9935f', 0, 0.12, -0.48 + k * 0.24, 1.2, 0.03, 0.12);
    for (const e of [-0.5, 0, 0.5]) pal.box('#a07c4b', e, 0, 0, 0.1, 0.12, 1.1);
    for (let k = 0; k < 7; k++) pal.box(k % 2 ? '#d9cba9' : '#c9b48a', 0.02 * (k % 3), 0.15 + k * 0.09, 0, 1.05, 0.085, 0.95);
    pal.solid(0, 0, 1.2, 1.1, 0.9);
    K.cabinet(G.at(14.6, -22.6, 0.3), COL.red);
    const c2 = G.at(2.6, -17.8, 0.5);
    c2.box('#3a62ad', 0, 0.25, 0, 0.8, 0.04, 1.3).box('#3a4042', 0, 0.29, -0.62, 0.7, 0.75, 0.04);
    for (const a of [-1, 1]) for (const q of [-1, 1]) c2.cyl('#1f2123', a * 0.33, 0.05, q * 0.55, 0.07, 0.18, 0.07, 8);
    for (let i = 0; i < 6; i++) c2.box(i % 2 ? COL.mdf : COL.ply, 0, 0.29 + i * 0.03, 0.05, 0.7 - i * 0.03, 0.026, 1, i * 0.05);
    c2.solid(0, 0, 0.8, 1.3, 1);
  }
  await breath();
  // --- robot cell in the east end
  {
    const p = G.at(58.6, -8.4);
    for (const [a, b, l, r] of [
      [0, 2.2, 4.4, 0],
      [0, -2.2, 4.4, 0],
      [2.2, 0, 4.4, PI / 2],
      [-2.2, 0, 4.4, PI / 2],
    ]) {
      const q = p.sub(a, b, r);
      for (let i = 0; i <= 3; i++) q.box(COL.yellow, -l / 2 + (i * l) / 3, 0, 0, 0.07, 2, 0.07);
      for (const y of [0.15, 1, 1.93]) q.box('#3a4042', 0, y, 0, l, 0.03, 0.03);
      for (let i = 1; i < 15; i++) q.box('#3a4042', -l / 2 + (i * l) / 15, 0.15, 0, 0.012, 1.8, 0.012);
      q.solid(0, 0, l, 0.12, 2);
    }
    p.pic('robot', 0, 1.6, 2.25, 1.6, 0.33).pic('robot', -2.25, 1.6, 0, 1.6, 0.33, -PI / 2);
    const o = '#e8762c';
    p.cyl('#3a4042', 0, 0, 0, 0.42, 0.25, 0.42, 14)
      .cyl(o, 0, 0.25, 0, 0.3, 0.45, 0.26, 14)
      .rod(o, 0, 0.85, 0, 0.24, 0.5, 'x', 14)
      .bar(o, [0, 0.85, 0], [0, 1.95, -0.35], 0.14, 8)
      .rod(o, 0, 1.95, -0.35, 0.19, 0.42, 'x', 14)
      .bar(o, [0, 1.98, -0.35], [0, 1.75, 0.75], 0.1, 8)
      .rod('#2b2d2f', 0, 1.74, 0.78, 0.09, 0.2, 'x', 10)
      .bar('#c9ced0', [0, 1.72, 0.8], [0, 1.35, 0.85], 0.04, 6)
      .box(COL.ply, 0, 0.5, 1.1, 1.2, 0.04, 0.8)
      .box('#6d7376', 0, 0, 1.1, 1, 0.5, 0.6);
    for (let i = 0; i < 7; i++) p.box('#c9826a', 0, 0.54 + i * 0.07, 1.1, 0.9 - (i % 2) * 0.1, 0.06, 0.12, i * 0.09);
    K.cabinet(G.at(63.6, -11.6, -0.5), COL.blue);
  }
  await breath();
  {
    const p = G.at(16.9, -6.9, 0);
    p.pic('up', 0, 2.55, 0.02, 1.7, 0.42)
      .pic('up', 0, 2.55, -0.02, 1.7, 0.42, PI)
      .cyl('#6d7376', -0.7, 2.75, 0, 0.008, 1.2, 0.008, 4)
      .cyl('#6d7376', 0.7, 2.75, 0, 0.008, 1.2, 0.008, 4);
  }

  await breath();
  // ================================================================ LEVEL 2
  const H2 = 3.95,
    zg = -3.4,
    gx = [17.4, 60.4];
  U.ceiling(
    shape(P2),
    H2,
    [
      [-1.7, 1.8, 3.12, 1],
      [-5.1, 1.9, 3.12, 1],
      [-8.1, 1.9, 3.12, 1],
      [-11, 1.5, 3.12, 0],
      [-13.4, 1.7, 3.12, 1],
      [-16.6, 1.7, 3.12, 1],
      [-20.6, 1.9, 3.12, 1],
      [-24, 1.9, 3.12, 1],
      [-27.4, 1.9, 3.12, 1],
      [-30.8, 1.9, 3.12, 1],
      [-34.2, 1.9, 3.12, 1],
    ],
    (z) => (z > -2 ? [xr(z)[0], 17] : z < -12 && z > -19 ? [18.2, 52.8] : xr(z)),
  );
  for (const [z, r] of [
    [-3.8, 0.16],
    [-6.6, 0.26],
    [-9.7, 0.3],
    [-9.2, 0.07],
  ])
    U.B.add(new T.CylinderGeometry(r, r, 46, 10), '#383c3e', 40, 3.55, z, 0, 0, PI / 2);
  await breath();
  U.glazing(F, [gx[0], 0], [], { h: H2 });
  U.glazing([gx[1], 0], E1, [], { h: H2 });
  U.glazing(A, F, [], { h: H2 });
  U.glazing([gx[0], 0], [gx[0], zg], [], { h: H2 });
  U.glazing([gx[1], zg], [gx[1], 0], [], { h: H2 });
  U.glazing([gx[0], zg], [gx[1], zg], [[11.4, 14]], { h: H2 });
  U.wall(D, E1, [['shut', DE / 2 - 0.9, DE / 2 + 0.9]], { h: H2 });
  U.wall(C, D, north, { h: H2 });
  U.wall(B, C, [['shut', BC / 2 - 0.9, BC / 2 + 0.9]], { h: H2 });
  U.wall(
    A,
    B,
    [
      ['win', 2, 5],
      ['win', 8.6, 11.2],
      ['door', 13.4, 16.4],
      ['win', 19.4, 22],
      ['win', 29, 32],
    ],
    { h: H2 },
  );
  const s2 = U.wall(
      [18, zS],
      [53, zS],
      [
        ['win', 1, 3.8],
        ['door', 8.6, 11.4],
        ['win', 12.4, 15.2],
        ['win', 19, 21.8],
        ['win', 22.2, 24.4],
        ['door', 26.6, 29.4],
        ['win', 30.4, 33.4],
      ],
      { h: H2 },
    ),
    n2 = U.wall([18, zN], [53, zN], [], { h: H2 });
  await breath();
  U.wall([18, zN], [18, zS], [['door', 2, 4.6]], { h: H2 });
  U.wall([53, zN], [53, zS], [['win', 2, 5]], { h: H2 });
  const mid2 = U.wall([36.6, zN], [36.6, zS], [['door', 4.4, 6.6]], { h: H2 });
  const mw = U.wall(
    [12, -22.4],
    [xr(-22.4)[1] + 0.2, -22.4],
    [
      ['win', 2, 5],
      ['door', 9.6, 12.4],
      ['win', 13.4, 16.4],
      ['win', 19, 22],
      ['win', 30, 33],
    ],
    { h: H2 },
  );
  U.wall(
    [12, -22.4],
    lerp(B, C, 0.5).map((v, i) => v + [1.8, -0.55][i]),
    [],
    { h: H2 },
  );
  mw.pic('mk2', 11, 2.72, 0.12, 2.7, 0.57).pic('a4a', 9.1, 1.6, 0.11, 0.3, 0.42).pic('nofood', 12.85, 1.8, 0.11, 0.34, 0.44);
  s2.pic('laser', 10, 2.67, 0.12, 1.9, 0.38)
    .pic('p3d', 28, 2.67, 0.12, 1.6, 0.38)
    .pic('v3', 8.2, 1.6, 0.11, 0.22, 1.1)
    .pic('v4', 26.1, 1.6, 0.11, 0.22, 1.1)
    .pic('beam', 11.9, 1.9, 0.11, 0.36, 0.46)
    .pic('eye', 15.6, 2.6, 0.11, 0.3, 0.39)
    .pic('nofood', 29.9, 1.9, 0.11, 0.36, 0.46)
    .pic('stn4', 1.2, 2.72, 0.11, 0.5, 0.2)
    .pic('stn5', 4, 2.72, 0.11, 0.5, 0.2)
    .pic('stn6', 6.6, 2.72, 0.11, 0.5, 0.2);
  await breath();
  for (const q of [4.4, 12, 18.6, 25, 34.2])
    s2.cyl('#c5cacb', q, 1.2, 0.13, 0.016, 1.8, 0.016, 5).box('#e3e4e2', q, 1.05, 0.12, 0.13, 0.17, 0.06);
  U.tape([
    [17.8, -9.1],
    [45, -9.1],
    [59, -9.1],
  ]);
  U.tape([
    [17.8, -9.1],
    [17.8, -4],
  ]);
  U.tape([
    [37.6, -17.6],
    [49, -17.6],
  ]);
  // balcony
  {
    const p = U.at((gx[0] + gx[1]) / 2, -0.12),
      l = gx[1] - gx[0] - 0.2;
    p.box('#e9e9e4', 0, 0, 0, l, 0.12, 0.1).box('#3c4144', 0, 1.06, 0, l, 0.05, 0.07).glass(0, 0.12, 0, l, 0.94);
    for (let i = 0; i <= 28; i++) p.box('#3c4144', -l / 2 + (i * l) / 28, 0, 0, 0.04, 1.08, 0.05);
    ctx.wall(...W(gx[0], -0.12), ...W(gx[1], -0.12), 0.12, Y2, Y2 + 1.15, false);
    for (const x of [22, 31, 40, 49, 57]) {
      const q = U.at(x, -0.6);
      q.box('#e4e3dc', 0, 0, 0, 2.2, 0.42, 0.5).box('#4a3a2c', 0, 0.42, 0, 2.1, 0.01, 0.4);
      for (let i = 0; i < 44; i++) {
        const a = i * 2.4,
          [X, Z] = q.P(-1 + i * 0.046, Math.sin(a) * 0.12);
        U.B.add(
          new T.ConeGeometry(0.05, 0.42 + (i % 5) * 0.07, 3),
          ['#4f8a34', '#6fa53f', '#3f7530', '#8dbb4e'][i % 4],
          X + Math.cos(a) * 0.08,
          0.58,
          Z + Math.sin(a) * 0.08,
          a,
          0.35 + (i % 3) * 0.2,
        );
      }
      q.solid(0, 0, 2.2, 0.5, 0.6);
    }
    for (const x of [27, 36]) {
      const q = U.at(x, -2.2);
      q.cyl('#e4e3dc', 0, 0.7, 0, 0.32, 0.03, 0.32, 14).cyl('#6d7376', 0, 0, 0, 0.03, 0.7);
      q.solid(0, 0, 0.6, 0.6, 0.8);
    }
  }
  await breath();
  // purple benches like the real ones: drill press, sander, vice, hoses
  K.vice(K.sander(K.drill(K.bench(U.at(19.9, -6.3, PI / 2), 2.2, { stn: 4, paper: 'a4b' }), -0.75), 0.05), 0.85, 0.05);
  K.sander(K.drill(K.bench(U.at(23.4, -6.3, PI / 2), 2.2, { stn: 5, paper: 'a4a' }), -0.75), 0.25);
  K.vice(K.drill(K.bench(U.at(26.9, -6.3, PI / 2), 2.2, { stn: 6 }), -0.7, -0.1, { bare: true }), 0.5, 0.05, { bare: true });
  // long rows of work tables
  for (const x of [32.4, 35.1, 37.8, 40.5])
    for (const z of [-5, -7.6]) {
      const p = K.table(U.at(x, z), 2.6, 0.95, '#d9cdb4'),
        k = Math.round(x * 3 + z),
        hero = z < -6 && (x === 35.1 || x === 40.5);
      for (const e of [-0.65, 0.65]) {
        chairsU.push([x + e, z + 0.78, PI + Math.sin(k + e) * 0.4]);
        if (!hero) chairsU.push([x + e, z - 0.78, Math.cos(k + e) * 0.4]);
      }
      if (hero) continue;
      if (k % 2) K.laptop(p, 0.5, 0.86, 0, 0, k % 3 ? 'cad' : 'code');
      else p.box('#2f7a5b', -0.5, 0.86, 0, 0.6, 0.006, 0.42).box(CARD[(k % 4) & 3] ?? '#f1ede3', -0.5, 0.867, 0, 0.26, 0.12, 0.2);
    }
  // electronics
  {
    hang(U.at(51.5, -8.9), 'elec', 2);
    for (const x of [46, 49.4, 52.8, 56.2]) {
      const p = K.table(U.at(x, -6.2), 2.8, 1.5, '#cfd3d2');
      p.box('#3f7f8c', 0, 0.86, 0.4, 2.2, 0.004, 0.5).box('#3f7f8c', 0, 0.86, -0.4, 2.2, 0.004, 0.5);
      for (const e of [-1.3, 1.3]) p.box('#9ea5a8', e, 0.86, 0, 0.04, 0.72, 0.04);
      p.box('#c5cacb', 0, 1.3, 0, 2.7, 0.03, 0.36).box('#c5cacb', 0, 1.56, 0, 2.7, 0.03, 0.3);
      for (let i = 0; i < 7; i++) p.box(['#2f6db4', '#c2352b', '#e0a52c', '#3f8f5b'][i % 4], -1.1 + i * 0.36, 1.59, 0, 0.26, 0.14, 0.24);
      for (const f of [0, PI]) {
        const q = p.sub(0, 0, f),
          [ha, hb] = q.P(0.2, 1.05);
        if (!f && (x === 52.8 || x === 49.4)) {
          chairsU.push([ha, hb, f + PI + 0.3]);
          continue;
        }
        q.box('#d9d6c8', -0.75, 1.33, 0.05, 0.34, 0.18, 0.2)
          .pic('scope', -0.79, 1.42, 0.153, 0.2, 0.14)
          .box('#2b2d2f', 0.45, 0.87, 0.3, 0.13, 0.1, 0.16)
          .pic('lcd', 0.45, 0.93, 0.382, 0.09, 0.045)
          .cyl('#c9ced0', 0.66, 0.87, 0.36, 0.035, 0.08, 0.045, 6)
          .bar('#2f6db4', [0.66, 0.92, 0.36], [0.72, 1.12, 0.44], 0.013)
          .box('#1f7a4a', 0.05, 0.875, 0.45, 0.16, 0.012, 0.1)
          .box('#2b2d2f', 0.05, 0.885, 0.45, 0.04, 0.01, 0.04)
          .box('#e0a52c', -0.35, 0.87, 0.42, 0.1, 0.03, 0.18);
        const [a, b] = q.P(0.2, 1.05);
        chairsU.push([a, b, f + PI + 0.3]);
      }
    }
  }
  await breath();
  // lounge corner
  {
    U.B.box('#8d86b8', 3, 0.022, -5.6, 5.4, 0.012, 4.2);
    K.sofa(U.at(2.6, -3.1, PI));
    K.sofa(U.at(6.9, -5.4, -PI / 2), 2.1, '#d0743c');
    const t = U.at(3.2, -5.3);
    t.box('#d9cdb4', 0, 0.38, 0, 1.2, 0.05, 0.7)
      .box('#3a4042', 0, 0, 0, 0.9, 0.38, 0.04)
      .box('#fdfdfb', -0.3, 0.43, 0, 0.3, 0.02, 0.22, 0.4)
      .cyl('#c2352b', 0.35, 0.43, 0.1, 0.04, 0.12)
      .cyl('#e8d9a8', 0.2, 0.43, -0.2, 0.075, 0.08, 0.09);
    t.solid(0, 0, 1.2, 0.7, 0.45);
    for (const [x, z, k] of [
      [1.4, -7.9, '#e6b04a'],
      [3.4, -8.6, '#5a4ba6'],
      [5.4, -8, '#86a94a'],
    ]) {
      U.B.add(new T.SphereGeometry(0.48, 12, 8), k, x, 0.24, z, 0, 0, 0, [1, 0.62, 1]);
      U.B.add(new T.SphereGeometry(0.3, 10, 7), k, x, 0.46, z - 0.2, 0, 0, 0, [1.1, 0.8, 0.7]);
      U.S.add('', x, 0.04, z, 1.5, 1.5, 0, -PI / 2);
      ctx.disc(...W(x, z), 0.35, Y2, Y2 + 0.5);
    }
    const [x, z] = lerp(A, F, 0.5),
      r = Math.atan2(-(F[1] - A[1]), F[0] - A[0]) + PI,
      p = U.at(x, z, r).sub(0, 0.45);
    p.box('#e9e9e4', 0, 0, 0, 3, 0.86, 0.6)
      .box('#c9a26b', 0, 0.86, 0, 3.1, 0.04, 0.64)
      .box('#2b2d2f', -0.9, 0.9, -0.05, 0.5, 0.29, 0.36)
      .box('#e6e6e0', 0.1, 0.9, 0, 0.2, 0.32, 0.22)
      .box('#c2352b', 0.7, 0.9, 0, 0.3, 0.1, 0.25)
      .box('#dfe3e3', 1.95, 0, 0, 0.65, 1.7, 0.62)
      .box('#9ba1a3', 1.95, 1.1, 0.315, 0.65, 0.015, 0.005)
      .pic('a4a', 1.95, 1.4, 0.32, 0.3, 0.42)
      .pic('a4b', 1.75, 0.8, 0.32, 0.22, 0.3);
    p.solid(0.35, 0, 4, 0.65, 1.7);
    for (const [t2, i] of [
      [10.4, 0],
      [18.6, 1],
      [21.2, 2],
      [23.8, 3],
      [28.5, 4],
      [31.5, 5],
    ]) {
      const q = U.at(...west(t2, 1.3), wr);
      q.box('#f0f0ec', 0, 0, 0, 0.7, 0.95, 0.7).glass(0, 0.96, 0, 0.66, 0.6, 0.66);
      if (i % 3 === 0)
        for (let k = 0; k < 7; k++)
          q.box('#f1ede3', 0, 0.95 + k * 0.06, 0, 0.46 - (k % 3) * 0.08, 0.012, 0.42, k * 0.18).box(
            '#c9a26b',
            0.12,
            0.95 + k * 0.06,
            0.1,
            0.02,
            0.06,
            0.02,
          );
      else if (i % 3 === 1)
        for (let k = 0; k < 9; k++) q.box('#d8bf95', -0.2 + k * 0.05, 0.95, 0, 0.012, 0.18 + Math.sin(k * 0.7) * 0.2 + 0.1, 0.42);
      else {
        q.box('#cfc7b2', 0, 0.95, 0, 0.56, 0.04, 0.56);
        for (let k = 0; k < 9; k++)
          q.box('#faf8f2', -0.18 + (k % 3) * 0.18, 0.99, -0.18 + Math.floor(k / 3) * 0.18, 0.12, 0.06 + ((k * 5) % 7) * 0.05, 0.12);
      }
      q.solid(0, 0, 0.7, 0.7, 1.5);
      q.pic('a4c', 0, 0.6, 0.356, 0.2, 0.28);
    }
    for (const t2 of [6.4, 12.2, 17.9, 26.4]) U.at(...west(t2, 0.11), wr).pic('poster', 0, 1.8, 0, 1.3, 0.87);
    hang(U.at(14, -6.9), 'down', 1.8);
    const big = K.table(U.at(7.6, -13.8), 3, 1.2, '#cfb184');
    big
      .box('#fdfdfb', -0.8, 0.86, 0, 0.84, 0.004, 0.59, 0.1)
      .box('#e8e0c8', 0.6, 0.86, 0.1, 0.5, 0.2, 0.36)
      .box('#c2352b', 0.6, 1.06, 0.1, 0.5, 0.02, 0.36)
      .cyl('#e6e6e0', 0.1, 0.86, -0.3, 0.035, 0.1);
    for (const [a, b, f] of [
      [-0.9, 0.95, PI],
      [0.1, 0.95, PI - 0.4],
      [1, 0.95, PI],
      [-0.6, -0.95, 0.2],
      [0.7, -0.95, 0],
    ])
      chairsU.push([7.6 + a, -13.8 + b, f]);
    for (const [x, z] of [
      [0.4, -12.6],
      [11.4, -5.6],
      [12.6, -15.6],
    ]) {
      const q = U.at(x, z);
      q.cyl('#e4e3dc', 0, 0, 0, 0.24, 0.5, 0.3, 12).solid(0, 0, 0.5, 0.5, 1);
      for (let i = 0; i < 26; i++) {
        const a = i * 2.4,
          k = 0.25 + (i % 4) * 0.1;
        U.B.add(
          new T.ConeGeometry(0.09, 0.95 + (i % 3) * 0.2, 3),
          ['#4f8a34', '#6fa53f', '#3f7530'][i % 3],
          x + Math.cos(a) * k * 0.6,
          0.98,
          z - Math.sin(a) * k * 0.6,
          a,
          0,
          -k,
        );
      }
    }
  }
  await breath();
  // --- laser room
  const LX = (i) => 19.8 + i * 2.72;
  for (let i = 0; i < 6; i++) {
    const p = K.laser(U.at(LX(i), -18.05), i, { bare: i === 4 || i === 5 });
    if (i < 4)
      p.glass(-0.05, 1.02, -0.02, 1.3, 0.02, 0.92)
        .box('#3c4144', -0.05, 1.0, 0.47, 1.36, 0.05, 0.05)
        .box('#c9ced0', -0.05, 1.03, 0.5, 0.4, 0.03, 0.03);
    p.cyl('#3c4144', 0.68, 1, -0.4, 0.015, 0.3).cyl(i === 3 ? '#e0a52c' : '#38c172', 0.68, 1.3, -0.4, 0.035, 0.08);
  }
  U.B.add(new T.CylinderGeometry(0.2, 0.2, 16.6, 12), '#b9bfc2', 27, 2.86, -18.72, 0, 0, PI / 2);
  for (let i = 0; i < 6; i++) U.B.add(new T.TorusGeometry(0.205, 0.015, 4, 14), '#8f9699', LX(i) + 1.2, 2.86, -18.72, PI / 2);
  const LM = Array.from({ length: 6 }, (_, i) => ({
      bar: UM.add('#8f9699', LX(i) - 0.1, 0.9, -18.05, 0.05, 0.05, 0.84),
      head: UM.add('#1f2123', LX(i) - 0.1, 0.88, -18, 0.1, 0.12, 0.08),
      dot: UM.add('#ff3a24', LX(i), 0.77, -18, 0.03, 0.03, 0.03),
    })),
    last5 = LM.splice(5, 1)[0],
    last4 = LM.splice(4, 1)[0];
  for (const q of [last4]) for (const i of [q.bar, q.head, q.dot]) UM.set(i, 0, -5, 0, 0, 0, 0);
  {
    const p = K.table(U.at(22.6, -14.5), 2.8, 1.1, '#cfb184');
    p.box(COL.mdf, 0.5, 0.86, 0, 0.9, 0.012, 0.6).box('#2b2d2f', 0.5, 0.873, 0, 0.7, 0.002, 0.45);
    for (let i = 0; i < 5; i++) p.box('#c9a26b', -0.8 + (i % 3) * 0.2, 0.86 + i * 0.012, (i % 2) * 0.1, 0.34, 0.012, 0.28, i * 0.4);
    p.box('#f0f0ec', -1.15, 0.86, -0.3, 0.2, 0.24, 0.12);
    const t = K.table(U.at(31.4, -14.2), 2.4, 1, '#d9cdb4');
    K.laptop(t, 0, 0.86, 0, 0, 'cad');
    t.box('#7fb4c9', 0.8, 0.86, 0, 0.4, 0.01, 0.4).box('#e0584a', 0.75, 0.87, 0.05, 0.3, 0.01, 0.2, 0.5);
    chairsU.push([31.4, -15.1, 0]);
    chairsU.push([22.2, -13.5, PI]);
    const o = U.at(18.6, -17.6);
    o.box('#2b2d2f', 0, 0, 0.6, 0.6, 0.75, 0.6);
    mid2
      .pic('codes', 1.2, 1.7, 0.11, 0.9, 0.67)
      .pic('codes', 1.2, 1.7, -0.11, 0.9, 0.67, PI)
      .pic('a4a', 2.2, 1.7, 0.11, 0.3, 0.42)
      .pic('a4b', 2.6, 1.7, 0.11, 0.3, 0.42);
  }
  await breath();
  // --- 3D printing
  const mine = { rack: 0, i: 1 };
  [38.3, 40.8, 45.6, 48.1].forEach((x, k) => {
    const p = K.rack(U.at(x, -18.55), 2.1, 0.6, [0.15, 0.82, 1.52], 1.95);
    for (let i = 0; i < 6; i++) printers.push([x - 0.7 + (i % 3) * 0.7, i < 3 ? 0.85 : 1.55, -18.55]);
    p.rb('#2c49a8', 0.6, 0.18, 0, 0.42, 0.18, 0.34, 0.02).box('#f0f0ec', -0.5, 0.18, 0, 0.3, 0.2, 0.3);
    if (k)
      for (let i = 0; i < 3; i++)
        U.B.add(
          new T.TorusGeometry(0.085, 0.032, 5, 12),
          ['#e8762c', '#2f6db4', '#f0f0ec', '#c2352b'][(i + k) % 4],
          x - 0.15 + i * 0.09,
          0.27,
          -18.5,
          PI / 2,
        );
  });
  {
    const p = K.rack(U.at(51.4, -18.5), 1.8, 0.7, [0.15, 0.82, 1.6], 1.9);
    for (let i = 0; i < 4; i++) {
      const a = i % 2 ? 0.44 : -0.44,
        y = i < 2 ? 0.18 : 0.86;
      p.box('#17191b', a, y, 0, 0.6, 0.58, 0.56)
        .glow('#2b3bff', a, y + 0.14, 0.285, 0.34, 0.32, 0.005)
        .box('#0f1122', a, y + 0.14, 0.29, 0.05, 0.2, 0.004);
    }
    n2.pic('poster', 27, 2.55, 0.11, 1.1, 0.7)
      .pic('poster', 21.2, 2.55, 0.11, 1.1, 0.7)
      .pic('a4a', 23.3, 2.5, 0.11, 0.35, 0.49)
      .pic('a4b', 28.6, 2.5, 0.11, 0.35, 0.49)
      .pic('nofood', 30.2, 2.5, 0.11, 0.36, 0.46);
    const t = K.table(U.at(37.4, -14.0, PI / 2), 1.9, 0.8, '#d9cdb4');
    t.box('#2b2d2f', -0.3, 0.86, 0, 0.62, 0.34, 0.42);
    const w2 = K.table(U.at(48.6, -13.7), 2.4, 0.9, '#d9cdb4');
    K.laptop(w2, -0.5, 0.86, 0, 0, 'cad');
    w2.box('#f0f0ec', 0.4, 0.86, 0, 0.14, 0.2, 0.14).box('#e8762c', 0.75, 0.86, 0.1, 0.12, 0.08, 0.2, 0.5);
    chairsU.push([48.1, -14.6, 0]);
    const k = U.at(43.2, -17.9);
    k.box('#1f2123', 0, 0.04, 0, 0.6, 0.05, 0.08)
      .box('#1f2123', 0, 0.04, 0, 0.08, 0.05, 0.5)
      .cyl('#1f2123', 0, 0.05, 0, 0.03, 0.95)
      .box('#1f2123', 0, 0.95, 0.1, 0.55, 0.03, 0.35)
      .box('#111', 0, 1.1, -0.04, 0.5, 0.34, 0.03)
      .pic('cad', 0, 1.27, -0.02, 0.47, 0.31);
    k.solid(0, 0, 0.55, 0.5, 1.2);
  }
  await breath();
  const hero = printers[1];
  printers.splice(1, 1);
  const HQ = !ctx.low,
    mm = MAT.move.clone();
  mm.vertexColors = true;
  const PH = new Movers(
      24,
      mm,
      (() => {
        const b = new Build();
        b.rbox('#ffffff', 0, -0.012, 0, 0.052, 0.062, 0.05, 0.006);
        if (HQ)
          b.rbox('#ff8a50', 0, 0.05, -0.004, 0.046, 0.026, 0.04, 0.005)
            .cyl('#e8c070', 0, -0.034, 0, 0.002, 0.022, 0.009)
            .add(new T.CylinderGeometry(0.02, 0.02, 0.008, 20), '#8a8f92', 0, 0.02, 0.028, 0, PI / 2);
        return b.geo();
      })(),
    ),
    PR = new Movers(
      24,
      mm,
      (() => {
        const b = new Build();
        for (const y of [0, 0.045]) b.bar('#ffffff', new T.Vector3(-0.17, y, 0), new T.Vector3(0.17, y, 0), 0.0045, HQ ? 10 : 4);
        for (const a of [-1, 1]) b.rbox('#e0762c', a * 0.165, -0.012, 0, 0.036, 0.07, 0.034, 0.005);
        return b.geo();
      })(),
    ),
    PO = new Movers(
      24,
      mm,
      (() => {
        const b = new Build(),
          n = HQ ? 28 : 8,
          k = HQ ? 14 : 3;
        for (let j = 0; j < k; j++)
          b.prism(
            j % 2 ? '#e9e9e9' : '#ffffff',
            Array.from({ length: n }, (_, i) => {
              const a = (i / n) * 2 * PI,
                r = 0.5 * (0.84 + 0.16 * Math.cos(a * 4)) * (1 - 0.22 * (j / k) ** 2),
                t = a + (j / k) * 0.9;
              return [Math.cos(t) * r, Math.sin(t) * r];
            }),
            0,
            j / k,
            0,
            1 / k,
            { bevel: 0 },
          );
        return b.geo();
      })(),
    );
  await breath();
  const PM = printers.map(([x, y, z], i) => {
    const col = ['#f0f0ec', '#e8762c', '#2f6db4', '#86b94a', '#c2352b', '#e6e0cf'][(i * 5) % 6];
    return {
      x,
      y,
      z,
      on: (i * 7) % 5 < 3,
      g: 0.2 + ((i * 37) % 60) / 100,
      w: 0.05 + (i % 4) * 0.02,
      head: PH.add('#3a3e41', x, y + 0.24, z + 0.005, 1, 1, 1),
      rail: PR.add('#c9ced0', x, y + 0.27, z - 0.03, 1, 1, 1),
      obj: PO.add(col, x, y + 0.112, z + 0.01, 0.1, (i * 7) % 5 < 3 ? 0.05 : i % 3 ? 0.09 : 1e-4, 0.1),
    };
  });
  // a print that gave up
  const pastaGeo = () => {
    const v = [];
    for (let i = 0; i < 70; i++) {
      const k = i * 1.7;
      v.push(
        new T.Vector3(
          Math.sin(k * 1.3) * (0.05 + 0.05 * Math.sin(i)),
          0.004 + (i / 70) * 0.13 + Math.sin(k * 2.1) * 0.02 * Math.min(1, i / 9),
          Math.cos(k * 0.9) * (0.05 + 0.05 * Math.cos(i * 1.4)),
        ),
      );
    }
    return new T.TubeGeometry(new T.CatmullRomCurve3(v), ctx.low ? 170 : 520, 0.0036, ctx.low ? 3 : 8);
  };
  await breath();
  // --- Makerspace 2
  {
    for (const [x, z, r] of [
      [21.8, -26.8, 0],
      [25.6, -29.8, 0],
      [21.8, -31, 0.1],
    ]) {
      const p = K.table(U.at(x, z, r), 2.6, 1.2, '#d9cdb4');
      K.laptop(p, -0.6, 0.86, 0.15, PI, 'code');
      K.laptop(p, 0.7, 0.86, -0.1, 0, 'cad');
      p.box('#1f2123', 0.05, 0.86, 0.1, 0.3, 0.1, 0.4)
        .rod('#1f2123', -0.12, 0.92, 0.25, 0.06, 0.04, 'x', 10)
        .rod('#1f2123', 0.22, 0.92, 0.25, 0.06, 0.04, 'x', 10)
        .box('#e8762c', 0.05, 0.96, 0.05, 0.2, 0.05, 0.2)
        .cyl('#c2352b', -1.05, 0.86, -0.35, 0.05, 0.1, 0.06)
        .cyl('#e8d9a8', 1.05, 0.86, 0.35, 0.05, 0.1, 0.06)
        .box('#2b2d2f', 0.3, 0.86, 0.35, 0.3, 0.03, 0.08, 0.6);
      for (const [a, b, f] of [
        [-0.6, 0.95, PI],
        [0.7, -0.95, 0],
      ]) {
        const [X, Z] = p.P(a, b);
        chairsU.push([X, Z, f + r]);
      }
    }
    for (const [x, z, r] of [
      [29.2, -29.6, 0.1],
      [25.4, -33.6, 0],
      [31, -33.2, 0.2],
      [39.6, -24.8, 0],
    ]) {
      const p = K.table(U.at(x, z, r), 2.4, 1.1, '#d9cdb4'),
        k = Math.round(x);
      if (k % 2) K.laptop(p, 0.4, 0.86, 0.1, PI, 'cad');
      p.box(['#e8762c', '#2f6db4', '#c2352b'][k % 3], -0.6, 0.86, 0, 0.42, 0.18, 0.3)
        .box('#2b2d2f', -0.05, 0.86, -0.2, 0.3, 0.06, 0.2, 0.4)
        .box('#c5cacb', 0.75, 0.86, -0.2, 0.36, 0.1, 0.24);
      for (const [a, b, f] of [
        [-0.5, 0.9, PI],
        [0.6, 0.9, PI],
        [0.3, -0.9, 0],
      ]) {
        const [X, Z] = p.P(a, b);
        chairsU.push([X, Z, f + r + a * 0.4]);
      }
    }
    {
      const g = U.at(16.2, -30.2, wr + PI / 2 - 2.2);
      for (let i = 0; i < 3; i++)
        for (let k = 0; k < 4; k++)
          g.box(['#5a4ba6', '#cfd3d3', '#cfd3d3', '#e8b23a'][(i * 3 + k) % 4], -0.9 + i * 0.6, 0.05 + k * 0.45, 0, 0.58, 0.43, 0.45).box(
            '#3a4042',
            -0.75 + i * 0.6,
            0.24 + k * 0.45,
            0.23,
            0.04,
            0.07,
            0.01,
          );
      g.solid(0, 0, 1.9, 0.5, 1.9);
    }
    const a = U.at(35.4, -26.6);
    a.box('#4c5658', 0, 0.02, 0, 3.8, 0.02, 3.8);
    for (const [x, z, w, d] of [
      [0, 1.9, 3.8, 0.08],
      [0, -1.9, 3.8, 0.08],
      [1.9, 0, 0.08, 3.8],
      [-1.9, 0, 0.08, 3.8],
    ]) {
      a.box('#c9a26b', x, 0, z, w, 0.3, d);
      a.solid(x, z, w, d, 0.4);
    }
    for (const [x, z, w, d] of [
      [-0.9, 0.5, 1.2, 0.05],
      [0.6, -0.7, 0.05, 1.4],
      [0.9, 0.9, 0.9, 0.05],
    ])
      a.box('#f0f0ec', x, 0.03, z, w, 0.2, d);
    a.box('#f0f0ec', 0, 0.042, -1.3, 3, 0.002, 0.04);
    const w = U.at(14.9, -25.4, 0.95);
    w.box('#9ba1a3', 0, 0.8, -0.03, 2.4, 1.24, 0.03).pic('wb2', 0, 1.42, 0, 2.3, 1.15).box('#9ba1a3', 0, 0.78, 0.04, 2.3, 0.03, 0.08);
    for (const e of [-1.1, 1.1]) w.box('#9ba1a3', e, 0, -0.03, 0.05, 2.05, 0.05).box('#9ba1a3', e, 0.05, -0.03, 0.06, 0.05, 0.6);
    w.solid(0, 0, 2.4, 0.2, 1.9);
    U.wb = w;
    const w3 = U.at(43.2, -23.1);
    w3.box('#9ba1a3', 0, 0.8, 0.03, 2.4, 1.24, 0.03).pic('wb1', 0, 1.42, 0, 2.3, 1.15, PI);
    for (const e of [-1.1, 1.1]) w3.box('#9ba1a3', e, 0, 0.03, 0.05, 2.05, 0.05).box('#9ba1a3', e, 0.05, 0.03, 0.06, 0.05, 0.5);
    w3.solid(0, 0, 2.4, 0.2, 1.9);
    K.sofa(U.at(28.4, -37.6, -0.25 + 0.5 * 0), 2.2, '#5a4ba6');
    const nr = Math.atan2(-(D[1] - C[1]), D[0] - C[0]);
    for (const [t, k] of [
      [0.26, 0],
      [0.4, 1],
      [0.54, 2],
    ]) {
      const sh = K.rack(U.at(...lerp(C, D, t), nr).sub(0, 0.5), 2.6, 0.55);
      for (let j = 0; j < 9; j++)
        sh.box(
          ['#2f6db4', '#2b2d2f', '#e0a52c', '#c2352b', '#dfe3e3'][(j + k) % 5],
          -1 + (j % 3) * 0.95,
          [0.18, 0.88, 1.58][Math.floor(j / 3)],
          0,
          0.6,
          0.16 + (j % 3) * 0.07,
          0.4,
        );
    }
    const t = K.table(U.at(33.2, -34.4, nr), 1.8, 0.7, '#e9e9e4');
    t.box('#e6e6e0', -0.5, 0.86, 0, 0.22, 0.28, 0.22);
    for (let i = 0; i < 6; i++)
      t.cyl(i % 2 ? '#c2352b' : '#e8c34a', 0 + (i % 3) * 0.16, 0.86 + Math.floor(i / 3) * 0.11, 0.05, 0.05, 0.1, 0.065, 8);
    for (let i = 0; i < 5; i++) {
      const q = U.at(47 + i * 0.75, -23.2 - (i % 2) * 0.5, i);
      q.box('#1f2123', 0, 0.08, 0, 0.36, 0.12, 0.46).box(['#e8762c', '#5a4ba6', '#86b94a'][i % 3], 0, 0.2, 0, 0.26, 0.1, 0.3);
      for (const u of [-1, 1]) for (const v of [-0.15, 0.15]) q.rod('#2b2d2f', u * 0.2, 0.09, v, 0.09, 0.05, 'x', 10);
    }
    ctx.rbox(...W(48.5, -23.4), 3.6, 1, r0, Y2, Y2 + 0.5);
  }
  await breath();
  // --- training corner in the east end
  {
    const w = U.at(65.4, -8.7, -PI / 2 - 0.3);
    for (const [x, z] of [
      [57.6, -14.6],
      [57.6, -12],
    ]) {
      const p = K.table(U.at(x, z), 2.6, 0.95, '#d9cdb4');
      for (const e of [-0.65, 0.65]) chairsU.push([x + e, z - 0.8, 0], [x + e, z + 0.8, PI]);
      p.box('#fdfdfb', 0.4, 0.86, 0, 0.42, 0.01, 0.3, 0.2);
    }
    U.wall([61.4, -16.4], [61.4, -11.4], [], { h: H2 }).pic('wb1', 2.5, 1.6, -0.11, 2.8, 1.4, PI).pic('poster', 2.5, 1.7, 0.11, 1.6, 1.06);
  }

  await breath();
  furnish(G, U);
  await breath();

  // ================================================================ what moves
  // chairs and printers as copies
  const copies = (geo, list, y = 0) => {
      const m = new T.InstancedMesh(geo, MAT.main, list.length),
        o = new T.Object3D();
      list.forEach((q, i) => {
        const pr = q.length === 3 && geo !== chairG;
        o.position.set(q[0], pr ? q[1] : y, pr ? q[2] : q[1]);
        o.rotation.y = pr ? 0 : q[2];
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
      });
      m.receiveShadow = true;
      m.computeBoundingSphere();
      return m;
    },
    chairG = chairGeo();
  // screen with the slots of the day
  const day = (S) => `${S.week}.${S.day}`,
    slots = { d: '', me: null, at: 0 },
    names = ['CHY', 'RYN', 'DEW', 'SHU', 'TIM', 'NAD', 'JX', 'ARI', 'BEN', 'LYN'],
    taken = (d, m, h) => {
      let q = 7;
      for (const k of d + m + ':' + h) q = (q * 331 + k.charCodeAt(0) * 57 + 11) % 99991;
      q = (q * q + 7919) % 99991;
      return q % 100 < (h > 11 && h < 19 ? 84 : 55) ? names[Math.floor(q / 100) % 10] : null;
    };
  await breath();
  const bt = canvas(768, 432, () => 0),
    bg = bt.image.getContext('2d');
  function drawSlots(S, h) {
    const d = day(S),
      me = S.flags?.fab_slot,
      own = me?.d === d ? me : null,
      X = (k) => 96 + (k - 9) * 51,
      w = 48;
    slots.d = d;
    slots.me = JSON.stringify(own);
    slots.at = Math.floor(h);
    bg.fillStyle = '#f5f5f8';
    bg.fillRect(0, 0, 768, 432);
    bg.fillStyle = '#5a4ba6';
    bg.fillRect(0, 0, 768, 56);
    bg.fillStyle = '#fff';
    bg.textBaseline = 'middle';
    bg.textAlign = 'left';
    bg.font = '800 28px Archivo, Arial';
    bg.fillText('Laser cutters, today', 18, 30);
    bg.textAlign = 'right';
    bg.font = '600 18px Archivo, Arial';
    bg.fillText('1 slot = 1 hour. No show, no mercy.', 752, 31);
    bg.textAlign = 'center';
    for (let k = 9; k < 22; k++) {
      bg.fillStyle = '#555';
      bg.font = '700 17px Archivo, Arial';
      bg.fillText(k > 12 ? k - 12 : k, X(k) + w / 2, 76);
      for (let m = 0; m < 6; m++) {
        const y = 94 + m * 54,
          t = taken(d, m, k),
          mineS = own && own.m === m && own.h === k;
        bg.fillStyle = mineS ? '#e4532d' : m === 3 ? '#d0d1d6' : t ? '#c9c3ea' : '#d6f0dc';
        bg.fillRect(X(k), y, w, 48);
        bg.fillStyle = mineS ? '#fff' : '#3b3560';
        bg.font = '700 15px Archivo, Arial';
        bg.fillText(mineS ? 'YOU' : m === 3 ? 'x' : (t ?? ''), X(k) + w / 2, y + 25);
      }
    }
    bg.fillStyle = '#222';
    for (let m = 0; m < 6; m++) {
      bg.font = '800 22px Archivo, Arial';
      bg.fillText('L' + (m + 1), 48, 120 + m * 54);
    }
    if (h >= 9 && h < 22) {
      bg.fillStyle = '#c2352b';
      bg.fillRect(X(h), 86, 3, 330);
    }
    bt.needsUpdate = true;
  }
  const tv = new T.Mesh(new T.PlaneGeometry(1.86, 1.05), new T.MeshBasicMaterial({ map: bt, color: '#e6e6e6' }));
  tv.position.set(23.6, 1.72, -11.84);
  U.B.box('#17191b', 23.6, 1.15, -11.88, 1.96, 1.14, 0.06);

  const g1 = G.finish();
  await breath();
  const g2 = U.finish();
  await breath();
  const cg = copies(chairG, chairsG),
    cu = copies(chairG, chairsU);
  for (const m of [cg, cu]) {
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    m.castShadow = !ctx.low;
  }
  g1.add(GM.m, cg);
  g2.add(UM.m, cu, copies(printerGeo(), printers), tv, PH.m, PR.m, PO.m);
  // stair with a drum each way, so that the hole never shows an empty world
  const gs = new T.Group();
  gs.rotation.y = r0;
  {
    const [x, z] = W(0, 0);
    gs.position.set(x, 0, z);
  }
  const tube = (b, r, y0, y1, col) => {
      const k = b.n.length;
      b.add(new T.CylinderGeometry(r, r, y1 - y0, 36, 1, true), col, SC[0], (y0 + y1) / 2, SC[1], 0, 0, 0, [-1, 1, 1]);
      for (let i = k; i < b.n.length; i++) b.n[i] *= -1;
    },
    uB = new Build(),
    dB = new Build();
  tube(stair, Rh, 4.08, Y2 + 0.045, '#e9e8e2');
  tube(uB, Rh + 0.01, Y2 + 0.05, Y2 + 3.1, '#c4c3bc');
  uB.add(new T.CircleGeometry(Rh + 0.02, 32), '#6d7071', SC[0], Y2 + 3.1, SC[1], 0, PI / 2);
  await breath();
  tube(dB, Rh + 0.01, 0.04, 4.1, '#989a97');
  dB.add(new T.CircleGeometry(Rh + 0.02, 32), COL.floor, SC[0], 0.042, SC[1], 0, -PI / 2);
  const flat = new T.MeshBasicMaterial({ vertexColors: true }),
    up = uB.mesh(flat, false),
    dn = dB.mesh(flat, false);
  (ctx.onNight ??= []).push((n) => flat.color.setScalar(1 - n * 0.45));
  gs.add(stair.mesh(MAT.main, false), up, dn);
  const [mx, mz] = W(28, -16);
  ctx.room(g1, mx, 0, mz, 64, 3);
  ctx.room(g2, mx, Y2, mz, 64, 3);
  {
    const [x, z] = W(...SC);
    ctx.room(gs, x, 2.5, z, 45, 3.6);
  }
  for (const [x, z] of [
    [8, -4],
    [21, -6],
    [30, -6],
    [40, -6],
    [49, -6],
    [58, -6],
    [23, -15.6],
    [30, -15.6],
    [40, -15.6],
    [48.5, -15.6],
    [5, -13],
    [26, -25],
    [35, -26],
    [20, -33],
    [46, -21],
    [-5, -8],
    [2, -20],
  ])
    for (const y of [0, Y2]) {
      const [X, Z] = W(x, z);
      ctx.lamp(X, y + 2.95, Z, 19, 15, '#fff4e2', 1);
    }
  await breath();
  {
    const f = wy(pt(a0 - 0.35, 1.5), 0),
      t = wy(pt(land[0] + 0.55, 2.9), Y2);
    ctx.lift('fabspiral', 'Spiral stair', [
      { level: 'Level 1', note: 'workshops, counter', y: 0, x: f[0], z: f[2], h: r0 + PI * 0.9 },
      { level: 'Level 2', note: 'laser cutters, 3D printers, Makerspace 2', y: Y2, x: t[0], z: t[2], h: r0 + PI / 2 },
    ]);
  }
  {
    const [X, Z] = W(LX(4), -16.75);
    ctx.place('laser', X, Y2, Z, r0 + PI);
  }

  const anims = [];
  const play = (sec, f) =>
    new Promise((res) => {
      const a = { t: 0, sec, f, res };
      anims.push(a);
      setTimeout(
        () => {
          if (anims.includes(a)) {
            anims.splice(anims.indexOf(a), 1);
            f(1);
            res();
          }
        },
        sec * 1000 + 2500,
      );
    });
  let clock = 0;
  const L = {
    ctx,
    T,
    G,
    U,
    GM,
    UM,
    W,
    r0,
    Y2,
    LX,
    PM,
    pastaGeo,
    hero,
    printerBare: () => {
      const m = new T.Mesh(printerGeo(true), MAT.main);
      m.position.set(0, hero[1], 0);
      return m;
    },
    gogAt,
    lockerAt: wy(G.locker.p.P(0, 0.3), 1.5),
    chairG: cg,
    chairU: cu,
    chairsG,
    chairsU,
    g1,
    g2,
    cells: at.cells,
    west,
    wr,
    LM,
    play,
    day,
    taken,
    names,
    drawSlots,
    halt: {},
    SC,
  };
  await breath();
  ctx.update((dt, t, P, S) => {
    if (gs.visible) {
      up.visible = !g2.visible;
      dn.visible = !g1.visible;
    }
    if (!g1.visible && !g2.visible) return;
    MAT.fill.value = (ctx.night ?? 0) * (g2.visible ? 0.17 : S.min / 60 < 22.5 && S.min / 60 > 7.5 ? 0.15 : 0.02);
    clock += dt;
    for (const a of [...anims]) {
      a.t = Math.min(1, a.t + dt / a.sec);
      a.f(a.t);
      if (a.t >= 1) {
        anims.splice(anims.indexOf(a), 1);
        a.res();
      }
    }
    const h = S.min / 60,
      open = h >= 8 && h < 22;
    if (g2.visible) {
      S.flags ??= {};
      const D = day(S),
        halt = L.halt[Y2];
      PM.forEach((q, i) => {
        if (!q.on || halt) return;
        const k = clock * (1.6 + (i % 5) * 0.3) + i,
          hh = 0.02 + ((q.g + clock * 0.0015) % 1) * 0.15,
          y = q.y + 0.112 + hh;
        PH.set(q.head, q.x + Math.sin(k) * q.w * 0.5, y + 0.036, q.z, 1, 1, 1);
        PR.set(q.rail, q.x, y + 0.04, q.z - 0.03, 1, 1, 1);
        PO.set(q.obj, q.x, q.y + 0.112, q.z + 0.01, q.w * 1.6, hh, q.w * (1.1 + (i % 3) * 0.3), i);
      });
      LM.forEach((q, i) => {
        if (halt) {
          UM.set(q.dot, 0, -5, 0, 0, 0, 0);
          return;
        }
        const on = open && (i === 0 || i === 2 || i === 1),
          k = clock * (0.7 + i * 0.13) + i * 2,
          a = Math.sin(k) * 0.42,
          b = Math.sin(k * 2.7) * 0.27;
        const x = LX(i) - 0.12 + (on ? a : 0.45),
          z = -18.05 + (on ? b : -0.3);
        UM.set(q.bar, x, 0.9, -18.05, 0.05, 0.05, 0.84);
        UM.set(q.head, x, 0.87, z, 0.1, 0.12, 0.08);
        const f = on ? 0.02 + Math.random() * 0.025 : 0;
        UM.set(q.dot, x, 0.765, z, f, f, f);
      });
      if (slots.d !== D || slots.at !== Math.floor(h) || slots.me !== JSON.stringify(S.flags.fab_slot?.d === D ? S.flags.fab_slot : null))
        drawSlots(S, h);
    }
  });
  await breath();
  (ctx.onNight ??= []).push((n, h) => {
    const off = h >= 22.5 || h < 7.5;
    g1.children.forEach((m) => {
      if (m.material === G.light) G.light.color.set(off ? '#4a4d52' : '#f8fbff');
    });
    MAT.pic.emissiveIntensity = 0.22 - n * 0.08;
  });
  folk(L);
  await breath();
  const X = await work(L);
  ctx.fab = { W, loc, test: X.laserTest, X, laser: async (api, panel) => ((await X.laserHelp(api)) === 'panel' ? panel() : null) };
}
const CARD = ['#f1ede3', '#d8bf95', '#e6e1d5', '#c79f6b'];

/** Cuts a star-shaped hole (first point = its middle) out of flat slabs between y0 and y1 that other modules laid over it. */
function carve(T, scene, hole, y0, y1) {
  scene.updateMatrixWorld(true);
  const xs = hole.map((p) => p[0]),
    zs = hole.map((p) => p[1]),
    b = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)],
    tris = [];
  for (let i = 1; i < hole.length - 1; i++) {
    const t = [hole[0], hole[i], hole[i + 1]],
      a = (t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[1][1] - t[0][1]) * (t[2][0] - t[0][0]);
    tris.push(a < 0 ? [t[0], t[2], t[1]] : t);
  }
  const box = new T.Box3(),
    v = new T.Vector3();
  scene.traverse((m) => {
    if (!m.isMesh || m.isInstancedMesh || !m.geometry?.attributes?.position) return;
    const g = m.geometry;
    if (!g.boundingBox) g.computeBoundingBox();
    box.copy(g.boundingBox).applyMatrix4(m.matrixWorld);
    if (box.max.x < b[0] || box.min.x > b[1] || box.max.z < b[2] || box.min.z > b[3] || box.max.y < y0 || box.min.y > y1 || g.groups.length)
      return;
    const names = Object.keys(g.attributes),
      at = names.map((n) => g.attributes[n]),
      sz = at.map((a) => a.itemSize),
      pi = names.indexOf('position'),
      n = g.index ? g.index.count : at[pi].count,
      id = (i) => (g.index ? g.index.getX(i) : i),
      hit = new Set(),
      W = [];
    const get = (i) => {
      v.fromBufferAttribute(at[pi], i).applyMatrix4(m.matrixWorld);
      return [v.x, v.y, v.z];
    };
    for (let i = 0; i < n; i += 3) {
      const t = [get(id(i)), get(id(i + 1)), get(id(i + 2))];
      if (t.some((p) => p[1] < y0 || p[1] > y1) || Math.max(...t.map((p) => p[1])) - Math.min(...t.map((p) => p[1])) > 0.05) continue;
      if (
        Math.max(...t.map((p) => p[0])) < b[0] ||
        Math.min(...t.map((p) => p[0])) > b[1] ||
        Math.max(...t.map((p) => p[2])) < b[2] ||
        Math.min(...t.map((p) => p[2])) > b[3]
      )
        continue;
      hit.add(i);
      W[i] = t;
    }
    if (!hit.size) return;
    const out = at.map(() => []),
      emit = (q) => q.forEach((p) => p.a.forEach((c, j) => out[j].push(...c))),
      mix = (p, q, t) => ({
        x: p.x + (q.x - p.x) * t,
        z: p.z + (q.z - p.z) * t,
        a: p.a.map((c, j) => c.map((u, k) => u + (q.a[j][k] - u) * t)),
      }),
      clip = (poly, A, B, keep) => {
        const r = [],
          f = (p) => ((B[0] - A[0]) * (p.z - A[1]) - (B[1] - A[1]) * (p.x - A[0])) * keep;
        for (let i = 0; i < poly.length; i++) {
          const p = poly[i],
            q = poly[(i + 1) % poly.length],
            a = f(p),
            c = f(q);
          if (a >= 0) r.push(p);
          if ((a > 0 && c < 0) || (a < 0 && c > 0)) r.push(mix(p, q, a / (a - c)));
        }
        return r;
      };
    for (let i = 0; i < n; i += 3) {
      const V = [0, 1, 2].map((k) => {
        const q = id(i + k);
        return { x: 0, z: 0, a: at.map((a, j) => Array.from({ length: sz[j] }, (_, c) => a.getComponent(q, c))) };
      });
      if (!hit.has(i)) {
        emit(V);
        continue;
      }
      V.forEach((p, k) => {
        p.x = W[i][k][0];
        p.z = W[i][k][2];
      });
      let parts = [V];
      for (const t of tris) {
        const next = [];
        for (let p of parts)
          for (let e = 0; e < 3 && p.length > 2; e++) {
            const o = clip(p, t[e], t[(e + 1) % 3], -1);
            if (o.length > 2) next.push(o);
            p = clip(p, t[e], t[(e + 1) % 3], 1);
          }
        parts = next;
      }
      for (const p of parts) for (let k = 1; k < p.length - 1; k++) emit([p[0], p[k], p[k + 1]]);
    }
    const ng = new T.BufferGeometry();
    names.forEach((k, j) => ng.setAttribute(k, new T.Float32BufferAttribute(out[j], sz[j])));
    m.geometry = ng;
  });
}
