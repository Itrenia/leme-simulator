// The bridge landing and the east side of level 5: a round sofa, a full size cardboard and plywood arch that a year built and nobody dared to throw away, a ping pong table, tall plants, recycling.
import { Build } from '../../engine/kit.js';
const PI = Math.PI;
/** A tall plant in a pot: bent stalks, broad leaves with a fold in the middle. */
function plant(e, x, z, h = 1.7, n = 13, pot = '#d8d4ca') {
  const { b, K, W, F, ctx, Y, LOW } = e;
  K.pot(x, z, 0.24, 0.42, pot);
  const [X, Z] = W(x, z);
  ctx.disc(X, Z, 0.24, Y, Y + 0.42);
  b.surface('plastic');
  for (let i = 0; i < n; i++) {
    const a = i * 2.4,
      k = 0.45 + (0.55 * ((i * 7) % n)) / n,
      l = h * k,
      lean = 0.16 + 0.34 * (1 - k),
      tx = X + Math.cos(a) * lean * l,
      tz = Z + Math.sin(a) * lean * l,
      y = 0.38 + l * 0.86;
    b.b.tube(
      '#6b8a4a',
      [
        [X + Math.cos(a) * 0.05, 0.36, Z + Math.sin(a) * 0.05],
        [X + Math.cos(a) * lean * l * 0.35, 0.36 + l * 0.5, Z + Math.sin(a) * lean * l * 0.35],
        [tx, y, tz],
      ],
      0.008,
      { seg: -5, steps: LOW ? 3 : 6 },
    );
    const L = 0.26 + 0.12 * k,
      w = 0.1 + 0.05 * k;
    b.b.sheet(
      i % 3 ? '#4f8a48' : '#6ba552',
      Build.at(tx, y, tz, -a + PI / 2),
      LOW ? 4 : 6,
      LOW ? 4 : 9,
      (u, v, o) => {
        const s = Math.sin(Math.PI * Math.min(1, v * 0.96 + 0.02)) ** 0.7,
          q = (u - 0.5) * 2;
        o.set(q * w * s, 0.05 * Math.sin(v * 2.4) - 0.16 * v * v + Math.abs(q) * 0.03 * s + 0.006 * Math.sin(v * 26) * Math.abs(q), v * L);
      },
      { both: true },
    );
  }
  b.surface();
}
/** Rounded bar bent round a middle, from angle a0 to a1. */
const arc = (b, c, X, Z, r, a0, a1, w, y0, y1, k = 0.05, n = 28) => {
  const o = [],
    m = 5;
  for (const [cx, cy, s] of [
    [w / 2 - k, y1 - k, 0],
    [-w / 2 + k, y1 - k, 1],
    [-w / 2 + k, y0 + k, 2],
    [w / 2 - k, y0 + k, 3],
  ])
    for (let i = 0; i <= m; i++) {
      const t = ((s + i / m) * PI) / 2;
      o.push([cx + Math.cos(t) * k, cy + Math.sin(t) * k]);
    }
  b.sweep(
    c,
    o,
    Array.from({ length: n + 1 }, (_, i) => {
      const a = a0 + ((a1 - a0) * i) / n;
      return [X + Math.cos(a) * r, 0, Z + Math.sin(a) * r];
    }),
    { smooth: true },
  );
};
export function landing(e) {
  const { b, K, W, F, at, keep, shade, ctx, Y, P, LOW } = e,
    cx = -78.8,
    cz = -0.9,
    n = LOW ? 10 : 40,
    a0 = -0.35,
    a1 = PI + 0.35;
  at(cx, cz, 0, () => {
    keep('lounge');
    b.surface('carpet').cyl('#7c8c84', 0, 0.004, -0.1, 2.05, 0.012, 2.05, 32).cyl('#98a79c', 0, 0.0165, -0.1, 1.9, 0.001, 1.9, 32);
    b.surface('fabric');
    arc(b.b, '#a4bd3a', cx, cz, 1.55, a0, a1, 0.78, 0.09, 0.42, 0.06, n);
    arc(b.b, '#93ab31', cx, cz, 1.9, a0, a1, 0.17, 0.3, 0.8, 0.075, n);
    b.surface('timber');
    for (let i = 0; i < 6; i++) {
      const a = a0 + ((a1 - a0) * (i + 0.5)) / 6;
      for (const r of [1.3, 1.85]) b.cyl('#7a5a38', Math.cos(a) * r, 0.01, Math.sin(a) * r, 0.02, 0.09, 0.028, 10);
      const [X, Z] = W(Math.cos(a) * 1.6, Math.sin(a) * 1.6);
      ctx.rbox(X, Z, 0.78, 0.86, -a, Y, Y + 0.42);
      const [U, V] = W(Math.cos(a) * 1.9, Math.sin(a) * 1.9);
      ctx.rbox(U, V, 0.17, 0.98, -a, Y + 0.42, Y + 0.8);
    }
    b.surface('timber').cyl('#cfae7c', 0, 0.36, -0.25, 0.42, 0.032, 0.42, 28);
    b.surface('metal');
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094;
      b.bar('#2b2e31', Math.cos(a) * 0.34, 0.016, -0.25 + Math.sin(a) * 0.34, Math.cos(a) * 0.12, 0.362, -0.25 + Math.sin(a) * 0.12, 0.016);
    }
    b.surface();
    const [X, Z] = W(0, -0.25);
    ctx.disc(X, Z, 0.4, Y + 0.34, Y + 0.392);
    shade(0, 0, 3.4, 2.6);
    b.surface('fabric')
      .b.pillow('#54455a', cx - 1.35, 0.5, cz + 0.62, 0.42, 0.15, 0.4, { ry: 1.1, rx: -0.9 })
      .pillow('#d9693f', cx + 1.05, 0.5, cz + 1.05, 0.42, 0.15, 0.4, { ry: -2.3, rx: -0.9 });
    b.surface();
    K.boba(0.12, -0.34, 0.392);
    K.stack(-0.12, -0.18, 0.28, 0.2, 3, 0.5, 0.392);
    K.bag(-0.9, -0.2, 1);
  });
  for (const [x, z, h] of [
    [-75.6, 1.9, 1.9],
    [-81.9, 1.7, 1.5],
    [-71.9, -8.3, 1.8],
  ])
    if (e.free(x, z, 1.8)) plant(e, x, z, h);
  // recycling, three holes
  at(-73.6, -11.6, 0, () => {
    keep('recycle');
    b.surface('plastic').rbox('#e4e2db', 0, 0.02, 0, 1.38, 0.86, 0.5, 0.03).box('#33363a', 0, 0, 0, 1.3, 0.03, 0.44);
    ['#2f6fb0', '#d9a63a', '#5d9152'].forEach((c, i) => {
      const x = (i - 1) * 0.44;
      b.rbox(c, x, 0.88, 0, 0.42, 0.035, 0.48, 0.012)
        .rbox(c, x, 0.16, 0.245, 0.36, 0.62, 0.02, 0.009)
        .surface('metal')
        .cyl('#16181a', x, 0.9152, 0, 0.115, 0.001, 0.115, 20)
        .surface('plastic');
      b.b.lathe(
        c,
        [
          [0.115, 0],
          [0.135, 0],
          [0.138, 0.008],
          [0.13, 0.014],
          [0.115, 0.01],
        ],
        -73.6 + x,
        0.914,
        -11.6,
      );
    });
    b.surface();
    const [X, Z] = W(0, 0);
    ctx.rbox(X, Z, 1.38, 0.5, F.r, Y, Y + 0.88);
    shade(0, 0, 1.4, 0.5);
  });
}
export function east(e) {
  const { b, K, W, F, at, keep, shade, ctx, Y, LOW, g, free, roll } = e;
  // the arch: ply ribs, card shingles, one walks through
  if (free(-18.3, -20, 3))
    at(-18.3, -20.2, 0.05, () => {
      keep('arch');
      const R = 1.5,
        H = 2.55,
        n = LOW ? 10 : 22,
        N = 8,
        D = 3.0,
        pt = (t, k = 1) => {
          const u = t * 2 - 1;
          return [u * R * k, H * k * (1 - Math.abs(u) ** 2.5)];
        };
      b.surface('plywood');
      for (let j = 0; j < N; j++) {
        const z = -D / 2 + (j * D) / (N - 1),
          k = 1 - 0.07 * Math.sin((j / (N - 1)) * PI);
        for (let i = 0; i < n; i++) {
          const [x0, y0] = pt(i / n, k),
            [x1, y1] = pt((i + 1) / n, k),
            l = Math.hypot(x1 - x0, y1 - y0),
            a = Math.atan2(y1 - y0, x1 - x0);
          b.box('#d7b684', (x0 + x1) / 2, (y0 + y1) / 2 - 0.045, z, l + 0.012, 0.09, 0.018, 0, 0, a, -1);
          if (i % 5 === 2) b.box('#a07a48', (x0 + x1) / 2, (y0 + y1) / 2 - 0.06, z + 0.012, 0.16, 0.12, 0.012, 0, 0, a, -1);
        }
      }
      b.surface('timber');
      for (let i = 1; i < 10; i++) {
        const [x, y] = pt(i / 10, 0.985);
        b.box('#c39a62', x, y - 0.012, 0, 0.03, 0.022, D + 0.14, 0, 0, 0, -1);
      }
      b.surface('paper');
      for (let i = 0; i < 12; i++)
        for (let j = 0; j < 7; j++) {
          if ((i * 5 + j * 3) % 11 < 3 || (i > 3 && i < 7 && j % 2)) continue;
          const [x0, y0] = pt((i + 0.06) / 12, 1.035),
            [x1, y1] = pt((i + 1.02) / 12, 1.02),
            a = Math.atan2(y1 - y0, x1 - x0);
          b.box(
            ['#c79d6b', '#b98f5c', '#d3ad7c', '#efe9dc'][(i + j * 2) % 4],
            (x0 + x1) / 2,
            (y0 + y1) / 2,
            -D / 2 + (j + 0.5) * (D / 7),
            Math.hypot(x1 - x0, y1 - y0) + 0.03,
            0.006,
            D / 7 - 0.02,
            0,
            ((j % 3) - 1) * 0.05,
            a,
            -1,
          );
        }
      b.surface();
      for (let i = 0; i < 16; i++) {
        const [x, y] = pt((i + 0.5) / 16, 0.93);
        g.box(['#ffe2a6', '#ffd07a'][i % 2], x, y - 0.03, -1.1 + (i % 4) * 0.73, 0.028, 0.036, 0.028);
        if (i) {
          const [u, v] = pt((i - 0.5) / 16, 0.93);
          b.bar('#2b2e31', u, v + 0.01, -1.1 + ((i - 1) % 4) * 0.73, x, y + 0.01, -1.1 + (i % 4) * 0.73, 0.004);
        }
      }
      for (const s of [-1, 1]) {
        b.surface('timber')
          .box('#a07a48', s * R, 0, 0, 0.14, 0.05, D + 0.1)
          .surface();
        const [X, Z] = W(s * (R - 0.04), 0);
        ctx.rbox(X, Z, 0.2, D + 0.1, F.r, Y, Y + 1.7);
        const [U, V] = W(s * 1.02, -0.3);
        b.surface('timber').rbox('#c79d6b', s * 1.02, 0.36, -0.3, 0.42, 0.03, 1.5, 0.01);
        for (const q of [-0.9, 0.3]) b.box('#a07a48', s * 1.02, 0, q, 0.36, 0.36, 0.03);
        b.surface();
        ctx.rbox(U, V, 0.42, 1.5, F.r, Y, Y + 0.39);
      }
      shade(-R, 0, 0.3, D);
      shade(R, 0, 0.3, D);
    });
  // ping pong
  if (free(-18.3, -1.4, 2.4))
    at(-18.3, -1.2, 0, () => {
      keep('pong');
      b.surface('plastic').rbox('#2f6a8a', 0, 0.735, 0, 1.52, 0.025, 2.74, 0.006);
      for (const [x, z, w, d] of [
        [0, 0, 0.004, 2.72],
        [-0.75, 0, 0.018, 2.74],
        [0.75, 0, 0.018, 2.74],
        [0, -1.36, 1.52, 0.018],
        [0, 1.36, 1.52, 0.018],
      ])
        b.box('#f4f3ee', x, 0.7601, z, w, 0.0006, d);
      b.surface('metal');
      for (const z of [-0.95, 0.95]) {
        for (const x of [-0.6, 0.6]) b.rbox('#2b2e31', x, 0, z, 0.045, 0.735, 0.045, 0.008);
        b.rbox('#2b2e31', 0, 0.62, z, 1.2, 0.05, 0.03, 0.006).rbox('#2b2e31', 0, 0.1, z, 1.2, 0.04, 0.03, 0.006);
      }
      for (const x of [-0.83, 0.83]) b.rbox('#2b2e31', x, 0.72, 0, 0.04, 0.2, 0.03, 0.006);
      b.surface('fabric').box('#f4f3ee', 0, 0.905, 0, 1.66, 0.014, 0.006);
      const nx = LOW ? 14 : 56;
      for (let i = 0; i <= nx; i++) b.box('#26323a', -0.82 + (i * 1.64) / nx, 0.76, 0, 0.0025, 0.146, 0.002, 0, 0, 0, 0);
      for (let i = 0; i < (LOW ? 4 : 9); i++) b.box('#26323a', 0, 0.768 + i * (LOW ? 0.036 : 0.016), 0, 1.64, 0.0022, 0.002, 0, 0, 0, 0);
      b.surface();
      const [X, Z] = W(0, 0);
      ctx.rbox(X, Z, 1.52, 2.74, F.r, Y + 0.7, Y + 0.76);
      ctx.rbox(X, Z, 1.66, 0.012, F.r, Y + 0.76, Y + 0.915);
      shade(0, 0, 1.5, 2.7);
    });
  for (const [x, z, h] of [
    [-22.6, -31.6, 1.9],
    [-14.6, -34.6, 1.6],
    [-22.3, -14.2, 1.8],
    [-14.5, -5.2, 2.0],
    [-22.0, 1.6, 1.7],
  ])
    if (free(x, z, 1.8)) plant(e, x, z, h, 13, h > 1.75 ? '#54455a' : '#d8d4ca');
  // lamps on a cord over the long tables
  for (const pz of [-33, -26.4, -8])
    if (free(-18.4, pz, 3))
      at(-18.4, pz, 0.06, () => {
        for (const z of [-0.8, 0.8]) {
          b.surface('metal').bar('#26282b', 0, 1.98, z, 0, 3.7, z, 0.006);
          const [X, Z] = W(0, z);
          b.b.lathe(
            '#a9c23a',
            [
              [0.19, 0],
              [0.185, 0.012],
              [0.15, 0.09],
              [0.07, 0.16],
              [0.03, 0.19],
              [0, 0.192],
            ],
            X,
            1.8,
            Z,
          );
          b.b.lathe(
            '#f6f3ea',
            [
              [0, 0.17],
              [0.066, 0.15],
              [0.145, 0.085],
              [0.18, 0.008],
              [0.19, 0],
            ],
            X,
            1.8,
            Z,
          );
          b.surface();
          const o = F.r;
          g.box('#fff0d0', 0, 1.845, z, 0.1, 0.03, 0.1);
        }
      });
  if (free(-23.2, -23, 2))
    at(-23.4, -23.2, PI / 2 - 0.05, () =>
      roll(
        2.2,
        1.4,
        [
          ['l6', -0.5, 0.86, 1, 0.706],
          ['p6', 0.6, 0.67, 0.78, 1.1],
        ],
        [
          ['l3', -0.5, 0.86, 1, 0.706],
          ['p1', 0.6, 0.67, 0.78, 1.1],
        ],
      ),
    );
}
