// The learning spine: a club fair along building 2, the big banner, a coffee cart by the way from the MRT, a busker past the bridge, lights and a hopping game further east.
import * as T from '../../engine/three.module.min.js';
import { LOW } from '../../engine/kit.js';
import {
  PI,
  A,
  fresh,
  torus,
  ALU,
  STEEL,
  DARK,
  WOOD,
  PLY,
  WHITE,
  rnd,
  pick,
  bx,
  frame,
  tent,
  table,
  skirt,
  stool,
  crate,
  carton,
  aframe,
  rollup,
  pole,
  mast,
  wheelie,
  recycle,
  manhole,
  cover,
  drain,
  hydrant,
  cabinet,
  cone,
  parasol,
  tray,
} from './dress_plaza_kit.js';
import { air } from './dress_plaza_live.js';
/** Middle of the spine and the south wall of building 2 at x. */
export const zc = (x) => (x < -89.2 ? 13.4 + (x + 148.7) * 0.0101 : 14.0 + (x + 89.2) * 0.0277),
  zw = (x) => 6.9 - (x + 143.4) * 0.0314,
  RY = 0.0314;
const Y = 0.748,
  TZ = 0.5; // top of a table cloth; where the table stands in its tent
const pot = (q, x, y, z, s = 1, col = '#b5633c') => {
  q.lathe(
    col,
    [
      [0.04 * s, 0],
      [0.056 * s, 0.09 * s],
      [0.062 * s, 0.09 * s],
      [0.062 * s, 0.105 * s],
      [0.05 * s, 0.105 * s],
    ],
    x,
    y,
    z,
    { seg: 10 },
  );
  q.cyl('#3b2c20', x, y + 0.09 * s, z, 0.05 * s, 0.008, 0.05 * s, 8);
};
const blades = (q, x, y, z, n, h, col = '#3f7d3a') => {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + x * 9;
    bx(
      q,
      i % 2 ? col : '#5c9a45',
      x + Math.cos(a) * 0.012,
      y,
      z + Math.sin(a) * 0.012,
      0.03,
      h * (0.7 + (0.3 * ((i * 7) % 5)) / 4),
      0.004,
      a,
      0.12 + 0.05 * (i % 3),
      0,
    );
  }
};
const leaves = (q, x, y, z, n, r, col = '#3f8a45') => {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + z * 7,
      k = 0.5 + (0.5 * ((i * 5) % 4)) / 3,
      p = [x + Math.cos(a) * r * k, y + r * (0.5 + 0.6 * k), z + Math.sin(a) * r * k];
    q.bar('#4a7a3a', [x, y, z], p, 0.004, 3);
    q.cyl(i % 2 ? col : '#56a052', p[0], p[1], p[2], r * 0.42, 0.004, r * 0.42, 7, a, 0.5, 0);
  }
};

// ---------------------------------------------------------------- what lies on each stall. Tent middle at 0, 0; the table in front of it, front is +z
const STALLS = [
  {
    id: 'robot',
    sign: 's0',
    col: '#1d3a52',
    val: '#48b6e8',
    who: {
      name: 'Jia Hao, Robot Room',
      lines: [
        'It follows a line. If got no line, it follows its heart.',
        'Join lah. We meet on Wednesdays. The robot comes on Thursdays.',
        'Do not touch the arm. It is shy, and also it pinches.',
      ],
    },
    goods(q) {
      const z = TZ;
      q.copy(TABLE, 0, 0, z);
      skirtAt(q, '#22262c', z);
      bx(q, '#f4f1e8', -0.5, Y, z, 0.56, 0.003, 0.56);
      q.cyl('#15171a', -0.5, Y + 0.003, z, 0.25, 0.002, 0.25, 28);
      q.cyl('#f4f1e8', -0.5, Y + 0.0045, z, 0.215, 0.002, 0.215, 28);
      q.cyl('#3a3f44', 0.52, Y, z - 0.05, 0.075, 0.04, 0.07, 14);
      q.cyl('#e8641f', 0.52, Y + 0.04, z - 0.05, 0.035, 0.07, 0.035, 10);
      q.bar('#e8641f', [0.52, Y + 0.1, z - 0.05], [0.42, Y + 0.44, z - 0.02], 0.022, 6);
      q.ball('#3a3f44', 0.42, Y + 0.44, z - 0.02, 0.034, 8);
      q.bar('#e8641f', [0.42, Y + 0.44, z - 0.02], [0.66, Y + 0.56, z + 0.14], 0.018, 6);
      bx(q, '#3a3f44', 0.68, Y + 0.5, z + 0.15, 0.05, 0.07, 0.012, 0.6);
      bx(q, '#3a3f44', 0.64, Y + 0.5, z + 0.19, 0.05, 0.07, 0.012, 0.6);
      bx(q, ALU, 0.05, Y, z + 0.12, 0.33, 0.014, 0.23);
      q.box('#23272b', 0.05, Y + 0.012, z - 0.03, 0.33, 0.22, 0.012, 0, -0.22, 0);
      bx(q, '#58b4e6', 0.05, Y + 0.03, z - 0.021, 0.3, 0.18, 0.004, 0, -0.22, 0);
      if (!LOW) {
        tray(q, '#3d6b9a', 0.1, Y, z - 0.24, 0.3, 0.18);
        for (let i = 0; i < 8; i++)
          bx(
            q,
            pick(['#e2445c', '#f3c843', '#2f8fb0', '#7fae4a', '#f4efe3']),
            (i % 4) * 0.065,
            Y + 0.006,
            z - 0.28 + Math.floor(i / 4) * 0.08,
            0.04,
            0.02,
            0.03,
            rnd(3),
          );
        bx(q, '#2f7a4a', 0.5, Y, z + 0.27, 0.17, 0.01, 0.11, 0.2);
        for (let i = 0; i < 4; i++)
          q.cyl(pick(['#22262b', '#3d6b9a', '#c8392f']), 0.45 + i * 0.035, Y + 0.01, z + 0.26 + (i % 2) * 0.03, 0.008, 0.025, 0.008, 6);
        torus(q, '#c8392f', -0.05, Y + 0.012, z + 0.25, 0.07, 0.012);
      }
      // the mascot behind the table: a robot of boxes that waves at nobody
      const mx = 1.0,
        mz = -0.75;
      q.box('#c9ced2', mx, 0.5, mz, 0.42, 0.52, 0.26);
      q.box('#dfe3e6', mx, 1.08, mz, 0.34, 0.28, 0.26);
      bx(q, STEEL, mx, 1.02, mz, 0.1, 0.06, 0.1);
      for (const s of [-1, 1]) {
        bx(q, STEEL, mx + s * 0.11, 0, mz, 0.11, 0.5, 0.14);
        q.ball('#58e6c0', mx + s * 0.08, 1.24, mz + 0.135, 0.035, 8);
      }
      q.bar(STEEL, [mx - 0.22, 0.94, mz], [mx - 0.38, 0.62, mz + 0.07], 0.035, 6);
      q.bar(STEEL, [mx + 0.22, 0.94, mz], [mx + 0.42, 1.3, mz + 0.05], 0.035, 6);
      q.bar(STEEL, [mx, 1.36, mz], [mx, 1.56, mz], 0.006, 4);
      q.ball('#e2445c', mx, 1.58, mz, 0.03, 8);
      bx(q, '#f3c843', mx, 0.72, mz + 0.133, 0.2, 0.12, 0.004);
      q.copy(CRATE.b, -0.95, 0, -0.9, 0.3);
      q.rbox('#c8392f', -0.95, 0.27, -0.9, 0.42, 0.2, 0.22, 0.02, 0.3);
      bx(q, DARK, -0.95, 0.47, -0.9, 0.16, 0.025, 0.03, 0.3);
    },
    live(L, F, ry) {
      const [x, z] = F(-0.5, TZ);
      L.box('#f0b429', x + 0.232, Y + 0.05, z, 0.1, 0.06, 0.15, [3, 1.1, 0], [x, Y, z]);
      L.box('#1d1f21', x + 0.232, Y + 0.02, z, 0.13, 0.04, 0.05, [3, 1.1, 0], [x, Y, z]);
      L.box('#58e6c0', x + 0.232, Y + 0.095, z + 0.05, 0.03, 0.03, 0.03, [3, 1.1, 0], [x, Y, z], 1.2);
      void ry;
    },
  },
  {
    id: 'bake',
    sign: 's1',
    col: '#d9772f',
    val: '#f6e3c5',
    who: {
      name: 'Aisyah, Bake Soc',
      lines: [
        'Free crumbs for freshmen. A whole bun is one fifty.',
        'We bake at 2 am. Not by choice, that is the oven booking.',
        'This one is pandan. This one is also pandan, we forgot the colour.',
      ],
    },
    goods(q) {
      const z = TZ;
      q.copy(TABLE, 0, 0, z);
      skirtAt(q, '#f3e6cf', z);
      bx(q, '#c8392f', 0, Y + 0.001, z, 0.5, 0.002, 0.8);
      for (const [tx, n] of [
        [-0.55, 0],
        [0.56, 1],
      ]) {
        tray(q, '#8b6b4a', tx, Y, z + 0.02, 0.46, 0.34, 0.03);
        const R = LOW ? 2 : 3,
          C = LOW ? 2 : 4;
        for (let i = 0; i < R; i++)
          for (let j = 0; j < C; j++)
            q.ball(
              n ? pick(['#7fae4a', '#9cc26a', '#d99a4e']) : pick(['#d99a4e', '#c47a35', '#e2b06a']),
              tx - 0.16 + j * (0.32 / (C - 1)),
              Y + 0.028,
              z - 0.09 + i * (0.22 / (R - 1)),
              [0.048, 0.03, 0.048],
              7,
            );
      }
      q.lathe(
        '#f4f1e8',
        [
          [0.07, 0],
          [0.02, 0.012],
          [0.016, 0.1],
          [0.13, 0.112],
          [0.13, 0.12],
        ],
        0,
        Y + 0.003,
        z + 0.1,
        { seg: 14 },
      );
      q.cyl('#f3d9c0', 0, Y + 0.123, z + 0.1, 0.1, 0.07, 0.1, 14);
      q.cyl('#f7ecdf', 0, Y + 0.193, z + 0.1, 0.102, 0.012, 0.1, 14);
      q.ball('#c8392f', 0, Y + 0.215, z + 0.1, 0.014, 6);
      if (!LOW) {
        for (let i = 0; i < 6; i++) {
          const cx = -0.14 + (i % 3) * 0.14,
            cz = z - 0.25 + Math.floor(i / 3) * 0.1;
          q.cyl('#e9d5b5', cx, Y + 0.003, cz, 0.026, 0.04, 0.034, 8);
          q.ball(pick(['#f0a8b8', '#fff7e6', '#6b4226']), cx, Y + 0.05, cz, [0.036, 0.026, 0.036], 7);
        }
        for (const jx of [-0.86, 0.87]) {
          q.lathe(
            '#cfe3ea',
            [
              [0.055, 0],
              [0.065, 0.02],
              [0.065, 0.15],
              [0.05, 0.17],
            ],
            jx,
            Y,
            z - 0.25,
            { seg: 10 },
          );
          q.cyl('#b98d5a', jx, Y + 0.17, z - 0.25, 0.054, 0.02, 0.054, 10);
          q.cyl('#c9995a', jx, Y + 0.004, z - 0.25, 0.058, 0.1, 0.058, 8);
        }
        q.rbox('#2f7a5b', 0.33, Y, z + 0.28, 0.2, 0.08, 0.14, 0.012, 0.15);
        bx(q, DARK, 0.33, Y + 0.08, z + 0.28, 0.07, 0.004, 0.012, 0.15);
        for (const cx of [-0.55, 0.56, 0]) bx(q, WHITE, cx, Y, z + 0.33, 0.08, 0.055, 0.003, 0, -0.25);
      }
      carton(q, -0.9, 0, -0.95, 0.5, 0.3, 0.4, 0.15);
      carton(q, -0.88, 0.3, -0.97, 0.44, 0.24, 0.36, -0.1);
      q.rbox('#2f6fb0', 0.85, 0, -0.9, 0.56, 0.34, 0.36, 0.03, -0.2);
      q.rbox(WHITE, 0.85, 0.34, -0.9, 0.58, 0.07, 0.38, 0.02, -0.2);
    },
    live(L, F) {
      const [x, z] = F(1.62, 1.62);
      [
        ['#e2445c', 0, 0, 2.75],
        ['#f3c843', 0.22, 0.1, 2.5],
        ['#f4efe3', -0.16, 0.18, 2.58],
        ['#f0a8b8', 0.05, -0.2, 2.36],
        ['#d9772f', -0.2, -0.1, 2.9],
      ]
        .slice(0, LOW ? 3 : 5)
        .forEach(([c, dx, dz, y], i) => {
          const ph = i * 1.3,
            prof = [
              [0.01, -0.21],
              [0.06, -0.17],
              [0.13, -0.09],
              [0.16, 0],
              [0.15, 0.08],
              [0.1, 0.15],
              [0.01, 0.185],
            ];
          L.round(c, x + dx, y, z + dz, LOW ? [prof[0], prof[2], prof[4], prof[6]] : prof, LOW ? 6 : 10, { mode: 6, amp: () => 0.07, ph });
          L.tris(
            '#d8d8d0',
            [
              [x, 1.1, z],
              [x + 0.012, 1.1, z],
              [x + dx, y - 0.2, z + dz],
            ],
            [6, (p) => (p[1] > 1.2 ? 0.07 : 0), ph],
            [x, 1.1, z],
          );
        });
    },
  },
  {
    id: 'plant',
    sign: 's2',
    col: '#7fae4a',
    val: '#e4efd6',
    who: {
      name: 'Mei Ling, Plant Swap',
      pose: 'phone',
      lines: [
        'Bring one, take one. Bring a dead one, take advice.',
        'This pothos survived three crits. Very resilient.',
        'Water it once a week. Not once a semester.',
      ],
    },
    goods(q) {
      table(q, 1.8, 0.76, '#b98d5a'); /* drawn at 0: moved below */
      const P = [
        [-0.75, 0.2],
        [-0.5, -0.12],
        [-0.22, 0.18],
        [0.05, -0.15],
        [0.32, 0.15],
        [0.58, -0.14],
        [0.78, 0.2],
        [-0.72, -0.2],
        [0.3, -0.24],
      ];
      P.slice(0, LOW ? 5 : 9).forEach(([px, pz], i) => {
        const s = 0.9 + (i % 3) * 0.22;
        pot(q, px, 0.742, pz, s, i % 4 === 1 ? '#e9e4d8' : i % 4 === 3 ? '#3d6b9a' : '#b5633c');
        i % 3 === 0
          ? blades(q, px, 0.742 + 0.09 * s, pz, LOW ? 3 : 6, 0.3 * s)
          : i % 3 === 1
            ? leaves(q, px, 0.742 + 0.09 * s, pz, LOW ? 3 : 6, 0.14 * s)
            : (() => {
                for (let k = 0; k < (LOW ? 4 : 8); k++)
                  q.ball(
                    k % 2 ? '#6aa86a' : '#4f9460',
                    px + Math.cos(k * 0.785) * 0.03 * s,
                    0.742 + 0.11 * s,
                    pz + Math.sin(k * 0.785) * 0.03 * s,
                    [0.022 * s, 0.014 * s, 0.022 * s],
                    5,
                  );
              })();
      });
      if (!LOW) {
        q.lathe(
          '#5d8f6a',
          [
            [0.085, 0],
            [0.1, 0.02],
            [0.1, 0.17],
            [0.08, 0.2],
            [0.06, 0.2],
          ],
          -0.05,
          0.742,
          0.27,
          { seg: 12 },
        );
        q.bar('#5d8f6a', [0.04, 0.8, 0.27], [0.24, 0.93, 0.27], 0.014, 6, 0.01);
        q.cyl('#5d8f6a', 0.25, 0.925, 0.27, 0.03, 0.012, 0.022, 8, 0, 0, -1.0);
        q.tube(
          '#5d8f6a',
          [
            [-0.13, 0.9, 0.27],
            [-0.2, 0.92, 0.27],
            [-0.22, 0.84, 0.27],
            [-0.14, 0.78, 0.27],
          ],
          0.008,
          { seg: 5, steps: 8 },
        );
      }
    },
    after(q) {
      q.copy(CRATE.w, -1.0, 0, -0.9, 0.2, 1.25);
      q.copy(CRATE.w, -1.0, 0.34, -0.9, -0.1, 1.25);
      q.copy(CRATE.w, 0.95, 0, -0.95, 0.4, 1.25);
      pot(q, -1.0, 0.7, -0.9, 1.9);
      leaves(q, -1.0, 0.86, -0.9, LOW ? 4 : 9, 0.34);
      pot(q, 0.95, 0.36, -0.95, 1.7, '#e9e4d8');
      blades(q, 0.95, 0.5, -0.95, LOW ? 4 : 9, 0.6);
      q.rbox('#5a4632', 0.3, 0, -1.05, 0.42, 0.13, 0.62, 0.04, 0.5);
      q.rbox('#6a5540', 0.32, 0.13, -1.03, 0.42, 0.13, 0.62, 0.04, 0.2);
      bx(q, '#e9e4d8', 0.32, 0.26, -1.03, 0.2, 0.002, 0.2, 0.2);
    },
    live(L, F, ry) {
      [
        [-0.75, 0.2, '#e2445c'],
        [0.32, 0.15, '#f3c843'],
        [0.78, 0.2, '#2f8fb0'],
      ].forEach(([lx, lz, c], i) => {
        const [x, z] = F(lx, lz + TZ),
          y = 1.32 + i * 0.07,
          s = Math.sin(ry),
          co = Math.cos(ry),
          pts = [];
        for (let k = 0; k < 4; k++) {
          const a = (k * PI) / 2,
            a2 = a + 0.9,
            r = 0.11;
          pts.push(
            [x, y, z],
            [x + Math.cos(a) * r * co, y + Math.sin(a) * r, z - Math.cos(a) * r * s],
            [x + Math.cos(a2) * r * 0.75 * co, y + Math.sin(a2) * r * 0.75, z - Math.cos(a2) * r * 0.75 * s],
          );
        }
        L.tris(c, pts, [2, 5 + i * 1.7, i], [x, y, z]);
        L.box('#d9d4c4', x - s * 0.012, y - 0.2, z - co * 0.012, 0.008, 0.42, 0.008);
      });
    },
  },
  {
    id: 'climb',
    sign: 's3',
    col: '#30283f',
    val: '#ffd94a',
    goods(q) {
      const z = TZ;
      q.copy(TABLE, 0, 0, z);
      skirtAt(q, '#30283f', z);
      for (let i = 0; i < 3; i++) {
        torus(q, '#e2445c', -0.6, Y + 0.025 + i * 0.04, z, 0.15 - i * 0.008, 0.022);
        if (i < 2) torus(q, '#3fa7d6', -0.18, Y + 0.025 + i * 0.04, z - 0.12, 0.13, 0.02);
      }
      [
        ['#f3c843', 0.22, 0.1],
        ['#f4efe3', 0.5, -0.08],
        ['#e8641f', 0.76, 0.12],
      ].forEach(([c, hx, hz], i) => {
        q.raw(new T.SphereGeometry(0.125, LOW ? 8 : 14, LOW ? 4 : 7, 0, PI * 2, 0, PI / 2), c, A(hx, Y, z + hz, i * 0.7));
        if (!LOW) bx(q, DARK, hx, Y + 0.02, z + hz, 0.26, 0.012, 0.02, i * 0.7);
      });
      if (!LOW) {
        q.cyl('#f4efe3', 0.05, Y, z + 0.27, 0.055, 0.12, 0.065, 10);
        q.ball('#ffffff', 0.05, Y + 0.12, z + 0.27, [0.05, 0.025, 0.05], 7);
        for (let i = 0; i < 6; i++)
          torus(q, i % 2 ? '#c9cdd0' : '#e2445c', -0.32 + i * 0.07, Y + 0.006, z + 0.3, 0.028, 0.005, true, i * 0.5, 4, 10);
      }
      q.rbox('#2f6fb0', 0.9, 0.02, -1.25, 1.1, 1.2, 0.12, 0.04, 0, -0.14);
      bx(q, DARK, 0.9, 0.04, -1.186, 0.06, 1.16, 0.004, 0, -0.14);
      q.copy(CRATE.r, -0.95, 0, -0.95, 0.5);
      torus(q, '#7fae4a', -0.95, 0.3, -0.95, 0.15, 0.022);
    },
  },
  {
    id: 'zine',
    sign: 's4',
    col: '#f0c3cf',
    val: '#7a1f45',
    goods(q) {
      const z = TZ,
        C = ['#f4efe3', '#f0a8b8', '#f3c843', '#9bd0c4', '#c9b8e6', '#e8641f', '#22262b'];
      q.copy(TABLE, 0, 0, z);
      skirtAt(q, '#f6dbe2', z);
      for (let s = 0; s < (LOW ? 3 : 5); s++) {
        const n = 2 + ((s * 7) % 5);
        for (let i = 0; i < (LOW ? 1 : n); i++)
          bx(
            q,
            C[(s + i) % 7],
            -0.72 + s * 0.24,
            Y + i * (LOW ? 0 : 0.007),
            z - 0.14,
            0.15,
            LOW ? n * 0.007 : 0.007,
            0.21,
            (rnd() - 0.5) * 0.14,
          );
        bx(q, C[(s + 3) % 7], -0.72 + s * 0.24, Y + n * 0.007, z - 0.2, 0.11, 0.001, 0.05);
      }
      if (!LOW) {
        for (let i = 0; i < 6; i++) bx(q, C[i], -0.75 + i * 0.1, Y + 0.004 + i * 0.002, z + 0.22, 0.15, 0.004, 0.21, -0.5 + i * 0.12, 0, 0);
        bx(q, '#2f7a5b', 0.5, Y, z + 0.14, 0.45, 0.004, 0.3, 0.1);
        bx(q, ALU, 0.48, Y + 0.004, z + 0.24, 0.4, 0.002, 0.03, 0.1);
        bx(q, '#f4efe3', 0.52, Y + 0.004, z + 0.1, 0.15, 0.002, 0.21, 0.3);
        bx(q, '#22262b', 0.68, Y, z - 0.22, 0.32, 0.03, 0.045, -0.2);
        bx(q, '#c8392f', 0.66, Y + 0.035, z - 0.224, 0.3, 0.02, 0.04, -0.2, 0, 0.09);
        q.cyl('#e9e4d8', 0.2, Y, z - 0.26, 0.04, 0.1, 0.04, 8);
        for (let i = 0; i < 5; i++)
          q.bar(
            pick(['#e2445c', '#2f8fb0', '#22262b', '#f3c843']),
            [0.2 + (i - 2) * 0.012, Y + 0.02, z - 0.26],
            [0.2 + (i - 2) * 0.03, Y + 0.2, z - 0.26 + (i % 2) * 0.03],
            0.004,
            3,
          );
      }
      q.copy(CRATE.r, 0.95, 0, -0.9, -0.3);
      for (let i = 0; i < (LOW ? 2 : 5); i++)
        q.cyl(
          '#f4efe3',
          0.88 + (i % 3) * 0.07,
          0.05,
          -0.95 + (i % 2) * 0.1,
          0.024,
          0.72,
          0.024,
          6,
          0,
          0.12 * (i % 2 ? 1 : -1),
          0.1 * (i - 2),
        );
      carton(q, -0.9, 0, -0.95, 0.44, 0.32, 0.34, 0.2);
      q.bar('#d8d8d0', [-1.47, 1.78, -1.4], [-1.47, 1.78, 1.4], 0.003, 3);
    },
    live(L, F, ry) {
      const C = ['#f4efe3', '#f0a8b8', '#f3c843', '#9bd0c4', '#c9b8e6', '#e8641f', '#2f8fb0', '#e2445c'];
      for (let i = 0; i < (LOW ? 4 : 8); i++) {
        const [x, z] = F(-1.47, -1.15 + i * (LOW ? 0.66 : 0.33));
        L.twin('white', x, 1.5, z, 0.2, 0.28, ry - PI / 2, { nx: 1, ny: 2, mode: 1, amp: 0.035, hold: (u, v) => 1 - v, color: C[i] });
      }
    },
  },
  {
    id: 'thrift',
    sign: 's5',
    col: '#efeade',
    val: '#22282b',
    goods(q) {
      const C = ['#3d6b9a', '#f4efe3', '#e2445c', '#22262b', '#7fae4a'];
      for (const s of [-1, 1]) {
        q.bar(STEEL, [s * 0.8 - 0.3, 0.06, 1.0], [s * 0.8 - 0.3, 1.58, 1.0], 0.014, 6);
        q.bar(STEEL, [s * 0.8 - 0.3, 0.06, 0.75], [s * 0.8 - 0.3, 0.06, 1.25], 0.014, 6);
        for (const k of [0.75, 1.25]) q.cyl(DARK, s * 0.8 - 0.3, 0, k, 0.03, 0.05, 0.03, 8);
      }
      q.bar(ALU, [-1.14, 1.58, 1.0], [0.54, 1.58, 1.0], 0.014, 6);
      q.bar(STEEL, [-1.1, 0.06, 1.0], [0.5, 0.06, 1.0], 0.012, 5);
      q.box(PLY, 0.95, 0, 0.6, 0.7, 0.42, 0.5);
      for (let s = 0; s < 3; s++)
        for (let i = 0; i < 3 + s; i++)
          bx(q, C[(s * 2 + i) % 5], 0.75 + s * 0.2, 0.42 + i * 0.03, 0.6, 0.18, 0.03, 0.3, (rnd() - 0.5) * 0.12);
      q.cyl('#c9cdd0', 1.2, 0.42, 0.42, 0.045, 0.11, 0.045, 10);
      bx(q, DARK, 1.2, 0.53, 0.42, 0.05, 0.003, 0.008);
      q.box(WOOD, -1.1, 0.05, -0.75, 0.5, 1.5, 0.04, 0.5, -0.13, 0);
      bx(q, '#b9cfd6', -1.092, 0.11, -0.737, 0.42, 1.38, 0.006, 0.5, -0.13, 0);
      bx(q, '#8f8a80', 0.2, 0, -0.6, 1.2, 0.008, 0.7, -0.1);
      for (let i = 0; i < (LOW ? 3 : 5); i++)
        for (const s of [-1, 1])
          q.rbox(
            pick(['#f4efe3', '#22262b', '#c8392f', '#3d6b9a', '#b98d5a']),
            -0.25 + i * 0.24 + s * 0.05,
            0.008,
            -0.6 + (i % 2) * 0.05,
            0.085,
            0.07,
            0.25,
            0.025,
            -0.1,
          );
    },
    live(L, F, ry) {
      const C = ['#e2445c', '#f4efe3', '#2f8fb0', '#22262b', '#f3c843', '#7fae4a', '#c9b8e6', '#d9772f', '#3d6b9a', '#f0a8b8'],
        n = LOW ? 5 : 10;
      for (let i = 0; i < n; i++) {
        const [x, z] = F(-1.0 + i * (1.4 / (n - 1)), 1.0),
          h = 0.62 + (i % 3) * 0.14;
        L.twin('white', x, 1.52 - h, z, 0.42, h, ry + PI / 2 - 0.55, {
          nx: 2,
          ny: 2,
          mode: 1,
          amp: 0.03,
          hold: (u, v) => 1 - v,
          color: C[i % 10],
        });
      }
    },
  },
  {
    id: 'tins',
    sign: 's6',
    col: '#f3c843',
    val: '#a3241f',
    who: {
      name: 'Darius, tins',
      at: [2.35, 0.75],
      h: -0.5,
      pose: 'talk',
      lines: [
        'Three balls, no prizes. We are very upfront.',
        'Knock all ten and I will clap. Sincerely.',
        'It is a fundraiser. For more tins.',
      ],
    },
    goods(q) {
      q.box(WOOD, 0, 0.98, -0.9, 2.2, 0.04, 0.32);
      for (const s of [-1, 1]) {
        for (const k of [-1, 1]) q.bar(PLY, [s * 0.85, 0.98, -0.9], [s * 0.85, 0, -0.9 + k * 0.3], 0.022, 4);
        bx(q, PLY, s * 0.85, 0.4, -0.9, 0.03, 0.04, 0.36);
      }
      q.bar(STEEL, [-1.42, 2.06, -1.44], [1.42, 2.06, -1.44], 0.012, 5);
      q.copy(STOOL.y, -0.5, 0, 1.25);
      tray(q, '#2f6fb0', -0.5, 0.457, 1.25, 0.26, 0.2, 0.035);
      bx(q, '#f4efe3', 0, 0.002, 1.75, 2.4, 0.003, 0.07);
      if (!LOW) {
        q.copy(CRATE.r, -1.1, 0, -0.2, 0.3);
        for (let i = 0; i < 5; i++)
          q.cyl(i % 2 ? '#c9cdd0' : '#b9bec2', -1.2 + (i % 3) * 0.09, 0.28, -0.26 + (i % 2) * 0.1, 0.04, 0.11, 0.04, 8);
      }
    },
    live(L, F, ry) {
      const [x, z] = F(0, -1.43);
      L.panel('stripe', x, 0.5, z, 2.8, 1.55, ry, { nx: 6, ny: 3, mode: 1, amp: 0.03, hold: (u, v) => Math.sin(PI * u) * (1 - v) });
    },
  },
];
let TABLE = null;
const CRATE = {},
  STOOL = {};
const skirtAt = (q, col, z) => {
  const s = fresh();
  skirt(s, col);
  q.copy(s, 0, 0, z);
};

export default async function fair(D, K) {
  const { ctx, b, low } = D,
    { L, put, stock, count } = K;
  TABLE = fresh();
  table(TABLE);
  for (const [k, c] of [
    ['b', '#2f6fb0'],
    ['r', '#c8392f'],
    ['w', '#b98d5a'],
    ['g', '#3f8f5a'],
  ]) {
    CRATE[k] = fresh();
    crate(CRATE[k], c);
  }
  for (const [k, c] of [
    ['r', '#c8392f'],
    ['y', '#e0b424'],
    ['b', '#2f6fb0'],
  ]) {
    STOOL[k] = fresh();
    stool(STOOL[k], c);
    stock('stool_' + k, STOOL[k]);
  }
  stock('crate_b', CRATE.b);
  stock('crate_r', CRATE.r);
  await D.breath();
  stock('crate_g', CRATE.g);
  for (const [id, f] of [
    ['rollup', rollup],
    ['pole', (q) => pole(q)],
    ['mast', (q) => mast(q)],
    ['aframe', (q) => aframe(q)],
    ['aframe_k', (q) => aframe(q, '#2a2d30')],
    ['wheelie', (q) => wheelie(q)],
    ['wheelie_b', (q) => wheelie(q, '#2f6fb0', '#e0b424')],
    ['recycle', recycle],
    ['manhole', (q) => manhole(q)],
    ['cover', (q) => cover(q)],
    ['drain', (q) => drain(q, 9.3)],
    ['hydrant', hydrant],
    ['cabinet', (q) => cabinet(q)],
    ['cone', (q) => cone(q)],
    ['rig', rig],
  ])
    D.stock(id, f);

  // ---- the stalls: seven tents with their backs to the blank wall of building 2
  const TX = [-131.5, -126.5, -121.5, -113.5, -108.5, -103.5, -98.5];
  STALLS.forEach((S, i) => {
    const x = TX[i],
      z = zw(x) + 2.0,
      F = frame(x, z, RY);
    D.stock('tent_' + S.id, (q) => {
      tent(q, S.col, S.val);
      for (const s of [-1, 1]) bx(q, ALU, s * 0.9, 2.08, 1.46, 0.02, 0.86, 0.02);
    });
    put('tent_' + S.id, x, z, RY, { fit: 0 });
    D.stock('stall_' + S.id, (q) => {
      if (S.after) {
        const t = fresh();
        S.goods(t);
        q.copy(t, 0, 0, TZ);
        S.after(q);
      } else S.goods(q);
    });
    put('stall_' + S.id, x, z, RY, { fit: 0 });
    S.live?.(L, F, RY);
    if (S.id !== 'thrift' && S.id !== 'tins') {
      const [px, pz] = F(0, TZ);
      ctx.rbox(px, pz, 1.84, 0.8, RY, 0, 0.75);
    } else if (S.id === 'thrift') {
      let p = F(-0.3, 1.0);
      ctx.rbox(p[0], p[1], 1.7, 0.5, RY, 0, 1.6);
      p = F(0.95, 0.6);
      ctx.rbox(p[0], p[1], 0.7, 0.5, RY, 0, 0.42);
    }
    {
      const [sx, sz] = F(0, 1.475);
      L.twin(S.sign, sx, 2.1, sz, 1.72, 0.86, RY, {
        nx: 4,
        ny: 2,
        mode: 1,
        amp: 0.012,
        hold: (u, v) => Math.sin(PI * u) * (0.3 + 0.7 * v),
      });
    }
    {
      const a = F(-1.5, 1.53),
        e = F(1.5, 1.53);
      L.festoon([a[0], 2.12, a[1]], [e[0], 2.12, e[1]], 0.1, 0.42);
    }
    if (S.who) {
      const [wx, wz] = F(...(S.who.at ?? [0, -0.25]));
      ctx.person({
        at: [wx, 0, wz],
        h: S.who.h ?? RY,
        pose: S.who.pose ?? 'stand',
        name: S.who.name,
        lines: S.who.lines,
        hours: [9.5, 19.5],
      });
    }
  });
  await D.breath();
  count('stalls');
  await D.breath();
  // ---- knock the tins: ten tins on a plank, three balls on a stool
  {
    const F = frame(TX[6], zw(TX[6]) + 2.0, RY),
      p = F(0, -0.9);
    ctx.rbox(p[0], p[1], 2.2, 0.32, RY, 0.94, 1.02);
    const w = F(0, -1.5);
    ctx.rbox(w[0], w[1], 3.0, 0.1, RY, 0, 2.2);
    const st = F(-0.5, 1.25);
    ctx.rbox(st[0], st[1], 0.3, 0.3, RY, 0, 0.46);
    const tg = fresh();
    tg.cyl('#c9cdd0', 0, 0, 0, 0.04, 0.11, 0.04, 12);
    tg.cyl('#c8392f', 0, 0.02, 0, 0.0405, 0.06, 0.0405, 12);
    tg.cyl('#f4efe3', 0, 0.04, 0, 0.041, 0.02, 0.041, 12);
    const tins = new T.InstancedMesh(tg.geo(), D.mat, 10),
      M = new T.Matrix4(),
      rot = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), RY),
      one = new T.Vector3(1, 1, 1),
      at = new T.Vector3();
    let n = 0,
      down = 0;
    for (let r = 0; r < 4; r++)
      for (let i = 0; i < 4 - r; i++) {
        const [x, z] = F((i - (3 - r) / 2) * 0.088, -0.88);
        tins.setMatrixAt(n++, M.compose(at.set(x, 1.02 + r * 0.111, z), rot, one));
      }
    tins.instanceMatrix.setUsage(T.DynamicDrawUsage);
    tins.castShadow = false;
    tins.userData.live = true;
    tins.name = 'plaza tins';
    ctx.scene.add(tins);
    K.far(tins, p[0], p[1], 75, low ? 0 : 16);
    const TH = [],
      PJ = [];
    for (let i = 0; i < 10; i++)
      TH[i] = ctx.thing({
        mesh: tins,
        index: i,
        shape: 'cyl',
        mass: 0.12,
        kind: 'can',
        stuff: 'metal',
        name: 'Tin',
        on: {
          rest(t, api) {
            if (t.fell && t.at && t.at.y > 0.9) {
              t.fell = false;
              down = Math.max(0, down - 1);
            } else if (!t.fell && t.at && t.at.y < 0.9) {
              t.fell = true;
              down++;
              const say = (m, s) => (api?.toast ?? ctx.ui?.toast)?.(m, s);
              if (down === 10) say('All ten. Darius claps, sincerely.', 4);
              else if (down === 1 || down === 5)
                say(down === 1 ? 'One tin down. No prizes, as promised.' : 'Five down. A small crowd of one is watching.', 3);
            }
          },
        },
      });
    if (!low) {
      const bg = fresh();
      bg.ball('#e8e04a', 0, 0.036, 0, 0.036, 12);
      const balls = new T.InstancedMesh(bg.geo(), D.mat, 3);
      for (let i = 0; i < 3; i++) balls.setMatrixAt(i, M.compose(at.set(st[0] + (i - 1) * 0.078, 0.47, st[1] + (i % 2) * 0.03), rot, one));
      balls.instanceMatrix.setUsage(T.DynamicDrawUsage);
      balls.castShadow = false;
      balls.userData.live = true;
      balls.name = 'plaza balls';
      ctx.scene.add(balls);
      K.far(balls, p[0], p[1], 60, 0);
      for (let i = 0; i < 3; i++)
        PJ.push(ctx.thing({ mesh: balls, index: i, shape: 'ball', mass: 0.14, bounce: 0.45, kind: 'ball', name: 'Tennis ball' }));
    }
    // a resting tin is as firm as a wall to whatever is thrown at it: so the knock is done here. Anything fast that comes close sends the tin flying and wakes the pile
    const nb = PJ.length;
    PJ.push(...TH);
    const was = PJ.map(() => null),
      cool = TH.map(() => -9);
    D.alive(p[0], p[1], 16, (dt, d, t) => {
      for (let i = 0; i < PJ.length; i++) {
        const o = PJ[i],
          a = o?.at;
        if (!a) continue;
        let q = was[i];
        if (!q) {
          was[i] = { x: a.x, y: a.y, z: a.z };
          continue;
        }
        const vx = (a.x - q.x) / dt,
          vy = (a.y - q.y) / dt,
          vz = (a.z - q.z) / dt,
          sp = Math.hypot(vx, vy, vz);
        q.x = a.x;
        q.y = a.y;
        q.z = a.z;
        if (o.held || sp < 1.6 || sp > 40 || (i >= nb && t < cool[i - nb] + 2)) continue;
        let any = false; /* a tin that was just knocked knocks no others: the pile falls by itself or not at all */
        for (let j = 0; j < 10; j++) {
          const tn = TH[j],
            c = tn?.at;
          if (!c || tn === o || t < cool[j]) continue;
          const dx = c.x - a.x,
            dy = c.y - a.y,
            dz = c.z - a.z;
          if (dx * dx + dy * dy + dz * dz > 0.03) continue;
          cool[j] = t + 0.6;
          any = true;
          const l = Math.hypot(vx, vz) || 1,
            k = Math.min(4.5, sp * 0.6);
          tn.wake?.();
          tn.throw?.([(vx / l) * k + dx * 6, 0.9, (vz / l) * k + dz * 6]);
        }
        if (any) for (const tn of TH) tn.wake?.();
      }
    });
  }
  await D.breath();
  // ---- between the tents
  {
    const g = (x, dz = 0) => [x, zw(x) + 2.0 + dz];
    put('rollup', ...g(-129, 1.2), RY, { fit: 0 });
    banner(L, 'r1', ...g(-129, 1.2), RY);
    put('crate_b', ...g(-129.2, -0.6), 0.3, { solid: [0.36, 0.36, 0.27] });
    put('crate_b', ...g(-129.15, -0.62), 0.1, { y: 0.27, fit: 0 });
    put('crate_r', ...g(-128.6, -0.9), -0.2, { solid: [0.36, 0.36, 0.27] });
    put('wheelie', ...g(-124.3, -0.9), RY, { solid: [0.54, 0.62, 0.98] });
    put('wheelie_b', ...g(-123.65, -0.9), RY, { solid: [0.54, 0.62, 0.98], fit: 0 });
    put('rollup', ...g(-124, 1.1), RY, { fit: 0 });
    banner(L, 'r4', ...g(-124, 1.1), RY);
    put('cabinet', ...g(-118.9, -1.45), RY, { solid: [1.0, 0.46, 1.38], fit: 0 });
    put('cone', ...g(-116.2, 0.2), 0.4, { fit: 0.2 });
    put('cone', ...g(-116.5, -0.7), 0.1, { fit: 0.2 });
    // spare tables leaning on the wall, a cable reel, a yellow cable cover across the gap
    {
      const [x, z] = g(-116.2, -1.55);
      for (let i = 0; i < 3; i++) b.box('#e9e7e1', x + i * 0.02, 0.02, z + i * 0.05, 1.8, 0.76, 0.04, RY, -0.16, 0);
      const [rx, rz] = g(-119.3, 0.3);
      b.cyl('#e8641f', rx, 0.05, rz, 0.2, 0.03, 0.2, 14, 0, 0, PI / 2);
      b.cyl('#e8641f', rx + 0.26, 0.05, rz, 0.2, 0.03, 0.2, 14, 0, 0, PI / 2);
      b.cyl('#22262b', rx + 0.13, 0.09, rz, 0.13, 0.23, 0.13, 12, 0, 0, PI / 2);
      bx(b, DARK, rx + 0.13, 0, rz, 0.4, 0.03, 0.34);
      ctx.rbox(rx + 0.13, rz, 0.45, 0.4, 0, 0, 0.42);
      if (!low) {
        b.tube(
          '#e8641f',
          [
            [rx + 0.13, 0.02, rz + 0.2],
            [rx + 0.5, 0.02, rz + 0.9],
            [-120.2, 0.02, rz + 1.1],
            [-121.2, 0.02, zw(-121.2) + 0.7],
          ],
          0.012,
          { seg: 5, steps: 14 },
        );
        b.tube(
          '#e8641f',
          [
            [rx + 0.13, 0.02, rz - 0.2],
            [rx - 0.1, 0.02, rz - 1.0],
            [-118.9, 0.02, zw(-118.9) + 0.85],
          ],
          0.012,
          { seg: 5, steps: 8 },
        );
      }
    }
    put('rig', ...g(-111, 0.15), RY, { fit: 0 });
    {
      const F = frame(...g(-111, 0.15), RY);
      for (const s of [-1, 1]) {
        const p = F(s * 0.62, 0);
        ctx.rbox(p[0], p[1], 0.1, 0.9, RY, 0, 2.3);
      }
      const p = F(0, 0.7);
      ctx.spot({
        id: 'plaza-hang',
        at: [p[0], 0, p[1]],
        r: 1.5,
        text: 'Hang from the bar',
        min: 2,
        fx: { energy: -3, sanity: 3 },
        say: [
          'Forty one seconds. Your forearms file a complaint.',
          'Twenty seconds. The Climb Crew pretends not to count.',
          'A full minute. Nobody saw. Typical.',
        ],
      });
    }
    put('rollup', ...g(-106, 1.0), RY, { fit: 0 });
    banner(L, 'r2', ...g(-106, 1.0), RY);
    for (let i = 0; i < 3; i++) put('stool_' + 'ryb'[i], ...g(-105.9, -0.9), i * 0.5, { y: i * 0.1, fit: 0 });
    {
      const [x, z] = g(-105.9, -0.9);
      ctx.rbox(x, z, 0.34, 0.34, 0, 0, 0.66);
    }
    put('hydrant', ...g(-101.1, -1.2), 0, { solid: [0.3, 0.3, 0.75], fit: 0 });
    put('aframe_k', ...g(-101.1, 1.3), RY + 0.3, { solid: [0.6, 0.55, 0.9] });
    board(L, 'crit', ...g(-101.1, 1.3), RY + 0.3, true, 0.52, 0.26, 0.45);
    put('recycle', ...g(-94.6, -1.25), RY, { solid: [1.42, 0.44, 0.97], fit: 0 });
  }
  await D.breath();
  // ---- the south side: bunting poles and standing boards on the edge of the way
  {
    const SP = [-129, -117.5, -106, -95.5],
      sz = (x) => zc(x) + 4.15,
      pk = (i) => [TX[i], 3.02, zw(TX[i]) + 2.0];
    SP.forEach(
      (x, i) =>
        put('pole', x, sz(x), 0, { solid: [0.3, 0.3, 2.2] }) &&
        pennant(L, x, sz(x), 4.2, 0.6 + i, ['#e2445c', '#f3c843', '#2f8fb0', '#7fae4a'][i]),
    );
    [
      [0, 0],
      [1, 0],
      [2, 1],
      [3, 1],
      [4, 2],
      [5, 2],
      [6, 3],
    ].forEach(([t, p]) => L.bunting(pk(t), [SP[p], 4.2, sz(SP[p])], 0.55));
    put('pole', -93.4, zw(-93.4) + 0.9, 0, { solid: [0.3, 0.3, 2.2] });
    L.bunting([SP[3], 4.2, sz(SP[3])], [-93.4, 4.2, zw(-93.4) + 0.9], 0.6);
    for (const [x, cell, r] of [
      [-127.6, 'p0', PI + 0.25],
      [-126.7, 'p1', PI - 0.2],
      [-107.5, 'p2', PI + 0.15],
      [-104.6, 'p3', PI - 0.3],
    ]) {
      if (put('aframe', x, sz(x) - 0.25, r, { solid: [0.6, 0.55, 0.9] })) board(L, cell, x, sz(x) - 0.25, r);
    }
    if (put('rollup', -116.2, sz(-116.2) - 0.1, PI, { fit: 0 })) banner(L, 'r3', -116.2, sz(-116.2) - 0.1, PI);
    put('crate_g', -118.6, sz(-118.6) - 0.15, 0.4, { solid: [0.36, 0.36, 0.27] });
    if (!low)
      for (let i = 0; i < 4; i++)
        bx(
          b,
          pick(['#f0a8b8', '#f3c843', '#9bd0c4']),
          -118.6 + (i - 1.5) * 0.02,
          0.02 + i * 0.012,
          sz(-118.6) - 0.15,
          0.21,
          0.012,
          0.3,
          0.4 + (rnd() - 0.5) * 0.3,
        );
  }
  await D.breath();
  count('gaps');
  await D.breath();
  // ---- the way in from the MRT: the big banner, the tube man, the coffee cart
  {
    const x = -139,
      z0 = zc(x) - 5.4,
      z1 = zc(x) + 5.4;
    put('mast', x, z0, 0, { solid: [0.62, 0.62, 0.6] });
    put('mast', x, z1, 0, { solid: [0.62, 0.62, 0.6] });
    L.twin('fair', x, 3.35, zc(x), 10.5, 1.75, -PI / 2, {
      nx: low ? 6 : 14,
      ny: 2,
      mode: 1,
      amp: 0.06,
      hold: (u, v) => Math.sin(PI * u) ** 0.6 * (0.5 + 0.5 * Math.cos(PI * v) ** 2),
    });
    if (!low)
      for (const [zz, s] of [
        [z0, 1],
        [z1, -1],
      ])
        for (const y of [3.4, 5.05]) b.bar('#d8d8d0', [x, y, zz], [x, y, zz + s * 0.2], 0.004, 3);
    D.stock('blower', (q) => {
      q.rbox('#e8641f', 0, 0.04, 0, 0.52, 0.46, 0.5, 0.04);
      q.cyl(DARK, 0, 0.5, 0, 0.3, 0.06, 0.33, 16);
      q.cyl('#1c1e20', 0.262, 0.14, 0, 0.17, 0.012, 0.17, 14, 0, 0, PI / 2);
      for (const [sx, sz] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ])
        bx(q, DARK, sx * 0.2, 0, sz * 0.2, 0.06, 0.04, 0.06);
    });
    const tx = -138.3,
      tz = 21.6;
    put('blower', tx, tz, 0.4, { solid: [0.55, 0.55, 0.55] });
    tubeman(L, tx, 0.56, tz, low);
  }
  await D.breath();
  {
    const cx = -146,
      cz = 23.2,
      ry = 2.36,
      F = frame(cx, cz, ry);
    D.stock('cart', cart);
    put('cart', cx, cz, ry, { solid: [1.9, 1.0, 1.0], fit: 0 });
    D.stock('parasol_g', (q) => parasol(q, '#22423a', '#f4efe3'));
    let p = F(1.2, -0.8);
    put('parasol_g', p[0], p[1], 0.3, { solid: [0.4, 0.4, 2.2], fit: 0 });
    p = F(0, 0.462);
    L.panel('coffee', p[0], 0.345, p[1], 1.04, 0.52, ry);
    p = F(1.55, 1.25);
    if (put('aframe_k', p[0], p[1], ry - 0.35, { solid: [0.6, 0.55, 0.9] }))
      board(L, 'menu', p[0], p[1], ry - 0.35, false, 0.42, 0.84, 0.02);
    D.stock('stanchion', (q) => {
      q.cyl('#3a3f44', 0, 0, 0, 0.17, 0.03, 0.16, 14);
      q.cyl('#c9cdd0', 0, 0.03, 0, 0.025, 0.9, 0.025, 8);
      q.cyl(DARK, 0, 0.9, 0, 0.035, 0.07, 0.035, 8);
    });
    const S = [F(-1.4, 1.3), F(-1.4, 2.9), F(0.1, 2.9)];
    S.forEach(([x, z]) => put('stanchion', x, z, 0, { solid: [0.3, 0.3, 0.95], fit: 0 }));
    for (let i = 0; i < 2; i++) b.bar('#22423a', [S[i][0], 0.9, S[i][1]], [S[i + 1][0], 0.9, S[i + 1][1]], 0.022, 4);
    p = F(-2.2, 0.3);
    put('crate_b', p[0], p[1], 0.2, { solid: [0.36, 0.36, 0.27] });
    put('crate_b', p[0] + 0.02, p[1] - 0.02, 0.5, { y: 0.27, fit: 0 });
    p = F(0, -0.85);
    ctx.person({
      at: [p[0], 0, p[1]],
      h: ry,
      pose: 'stand',
      name: 'Kai, Slow Drip',
      lines: [
        'Kopi is one eighty. The fancy one is for when your bursary comes in.',
        'No wifi here. You have to talk to somebody, sorry.',
        'You look like a late person. I make it fast.',
      ],
      hours: [7.5, 18.5],
    });
    p = F(0.2, 1.3);
    ctx.spot({
      id: 'plaza-kopi',
      at: [p[0], 0, p[1]],
      r: 1.6,
      text: 'Buy a kopi from the cart, $1.80',
      when: (h, S2) =>
        h < 7.5 || h > 18.5 ? 'The cart is shut. The smell is still here.' : S2.cash < 1.8 ? 'You count your coins. Not today.' : true,
      min: 3,
      fx: { cash: -1.8, energy: 9 },
      say: [
        'Honest kopi. It does what it says.',
        'Kai draws a small frowning face on the cup. It is you at 8 am.',
        'Hot. You burn your tongue like a professional.',
      ],
    });
    if (!low) {
      const s = F(0.35, -0.05);
      K.far(air(ctx, s[0], 1.5, s[1], 9, 0, 0.1, 0.7, 0.16), s[0], s[1], 45, 0);
    }
  }
  await D.breath();
  // ---- under the bridge: a brass rose in the floor and the drains where the roof drips
  {
    const x = -81,
      z = zc(x),
      y = K.Y0;
    b.cyl('#55585b', x, y, z, 1.3, 0.004, 1.3, 40);
    b.add(new T.RingGeometry(1.06, 1.16, low ? 20 : 48), '#b08d4a', x, y + 0.0055, z, 0, -PI / 2);
    for (let i = 0; i < 8; i++)
      b.prism(
        i % 2 ? '#8f7038' : '#c9a35a',
        [
          [0, i % 2 ? 0.7 : 1.02],
          [0.1, 0.12],
          [-0.1, 0.12],
        ],
        x,
        y + 0.004,
        z,
        0.002,
        { ry: (i * PI) / 4, bevel: 0 },
      );
    b.cyl('#c9a35a', x, y + 0.004, z, 0.14, 0.003, 0.14, 16);
    for (const dx of [-89.9, -73.7]) put('drain', dx, zc(dx), 0, { fit: 0, y });
  }
  // ---- the busker east of the bridge
  {
    const bx0 = -71.6,
      bz0 = 21.7,
      ry = PI + 0.25,
      F = frame(bx0, bz0, ry),
      go = [11, 23];
    D.stock('amp', amp);
    D.stock('mic', mic);
    D.stock('guitar', guitar);
    D.stock('case', gcase);
    let p = F(-1.05, -0.25);
    put('amp', p[0], p[1], ry + 0.3, { solid: [0.52, 0.32, 0.56] });
    p = F(0.05, 0.5);
    put('mic', p[0], p[1], ry, { fit: 0 });
    p = F(0.95, -0.2);
    put('guitar', p[0], p[1], ry - 0.3, { solid: [0.4, 0.4, 1.0] });
    p = F(0.15, 1.55);
    put('case', p[0], p[1], ry + 0.12, { fit: 0 });
    const cs = p;
    p = F(1.45, 1.35);
    if (put('aframe_k', p[0], p[1], ry - 0.3, { solid: [0.6, 0.55, 0.9] })) board(L, 'tips', p[0], p[1], ry - 0.3, false, 0.52, 0.26, 0.5);
    [
      [-1.25, 3.1, 'r'],
      [0.05, 3.4, 'b'],
      [1.3, 3.05, 'r'],
    ].forEach(([lx, lz, c], i) => {
      const s = F(lx, lz);
      if (put('stool_' + c, s[0], s[1], i, { solid: [0.3, 0.3, 0.44] }))
        ctx.seat({ at: [s[0], 0, s[1]], h: Math.atan2(bx0 - s[0], bz0 - s[1]), height: 0.455, kind: 'chair', name: 'Stool' });
    });
    ctx.person({
      at: [bx0, 0, bz0],
      h: ry,
      pose: 'stand',
      name: 'Faiz, busking',
      lines: [
        'Requests are two dollars. To make me stop is five.',
        'I only know four chords. They are good chords.',
        'Later I play the sad one. For people with studio at eight.',
      ],
      hours: go,
    });
    ctx.spot({
      id: 'plaza-busk',
      at: [cs[0], 0, cs[1]],
      r: 1.4,
      text: 'Drop a dollar in the guitar case',
      when: (h, S2) =>
        h < go[0] || h > go[1]
          ? 'Nobody is playing. The case has gone home too.'
          : S2.cash < 1
            ? 'You pat your pockets. You nod instead.'
            : true,
      fx: { cash: -1, sanity: 4 },
      say: [
        'He nods and plays your walking speed.',
        'The coin lands on a five dollar note. You feel briefly rich.',
        'He switches to a major key, just for you.',
      ],
    });
    if (!low) {
      p = F(-1.05, -0.25);
      b.rbox('#3d6b9a', p[0], 0.56, p[1], 0.22, 0.16, 0.18, 0.02, ry + 0.3);
      b.cyl('#c9cdd0', p[0] + 0.02, 0.6, p[1] - 0.1, 0.05, 0.02, 0.05, 10, ry + 0.3, PI / 2);
      K.far(air(ctx, p[0], 0.75, p[1] - 0.2, 22, 1, 0.07, 3.4, 1.8), p[0], p[1], 60, 0);
    }
  }
  await D.breath();
  count('bridge');
  await D.breath();
  // ---- further east: lights over the way, a hopping game, covers and leaves
  {
    const N = (x) => [x, zc(x) - 4.75],
      S = (x) => [x, zc(x) + 4.2],
      P = [N(-66), S(-57), N(-48), S(-39), N(-30)];
    P.forEach(
      ([x, z], i) =>
        put('pole', x, z, 0, { solid: [0.3, 0.3, 2.2] }) &&
        pennant(L, x, z, 4.2, 1.2 + i * 0.8, ['#f5873a', '#2f8f83', '#e2445c', '#f3c843', '#7a4fb0'][i]),
    );
    for (let i = 0; i + 1 < P.length; i++) L.festoon([P[i][0], 4.22, P[i][1]], [P[i + 1][0], 4.22, P[i + 1][1]], 0.75, 0.48);
    hop(D, K, -46.4, zc(-44) + 3.3);
    const y = K.Y0;
    for (const [x, dz, r] of [
      [-124, 1.5, 0.3],
      [-92.2, -2.6, 1],
      [-55, 0.8, 2],
      [-30.5, -2.1, 0.5],
    ])
      put('manhole', x, zc(x) + dz, r, { fit: 0, y });
    for (const [x, dz] of [
      [-110.5, 3.1],
      [-63, -3.4],
      [-36, 3.6],
    ])
      put('cover', x, zc(x) + dz, 0.03, { fit: 0, y });
    if (!low)
      for (let i = 0; i < 70; i++) {
        const x = -64 + rnd(40),
          z = zc(x) + 4.2 + rnd() * rnd() * 1.4;
        bx(b, pick(['#8a6a2f', '#a37a35', '#6f5a2a', '#b08b3d', '#7d8a3a']), x, y, z, 0.05 + rnd(0.05), 0.002, 0.03 + rnd(0.02), rnd(6));
      }
    put('hydrant', -68.2, 23.4, 0.5, { solid: [0.3, 0.3, 0.75] });
    put('cone', -74.2, 19.0, 0.3, { fit: 0 });
  }
  await D.breath();
  count('east');
}

/** A small flag at the top of a pole. */
export function pennant(L, x, z, h, ry, col) {
  const c = Math.cos(ry),
    s = Math.sin(ry);
  L.panel('white', x + c * 0.3, h - 0.42, z - s * 0.3, 0.56, 0.34, ry, {
    nx: LOW ? 1 : 3,
    ny: 1,
    mode: 1,
    amp: 0.07,
    hold: (u) => u,
    color: col,
  });
  return true;
}
/** The print of a roll-up banner at x, z. */
export function banner(L, cell, x, z, ry) {
  const s = Math.sin(ry),
    c = Math.cos(ry);
  L.panel(cell, x + s * 0.012, 0.085, z + c * 0.012, 0.85, 1.96, ry, {
    nx: 1,
    ny: LOW ? 2 : 4,
    mode: 1,
    amp: 0.012,
    hold: (u, v) => Math.sin(PI * v),
  });
  L.panel('white', x - s * 0.002, 0.085, z - c * 0.002, 0.85, 1.96, ry + PI, { color: '#c9ccd0' });
}
/** A sheet on the face of a standing board at x, z. both: also on the back. */
export function board(L, cell, x, z, ry, both = false, w = 0.5, h = 0.5, up = 0.2) {
  const t = 0.27;
  for (const k of both ? [0, 1] : [0]) {
    const r = ry + k * PI,
      s = Math.sin(r),
      c = Math.cos(r),
      a = 0.06 + up,
      d = 0.262 - a * Math.sin(t) + 0.014;
    L.panel(cell, x + s * d, 0.041 + a * Math.cos(t), z + c * d, w, h, r, { tilt: t });
  }
}
/** The red tube man who waves over the fair. */
export function tubeman(L, x, y, z, low) {
  const H = 5.2,
    n = low ? 7 : 16,
    an = low ? 3 : 6,
    ph = 1.7,
    col = (j) => (j % 4 < 2 ? '#e2342f' : '#ef4a3a'),
    prof = Array.from({ length: n + 1 }, (_, i) => [i === n ? 0.06 : 0.3 - 0.03 * (i / n), (i / n) * H]);
  L.round(col, x, y, z, prof, low ? 7 : 12, { mode: 4, amp: (h) => h, ph });
  for (const s of [-1, 1])
    L.round(
      '#ef4a3a',
      x + s * 0.25,
      y + 3.5,
      z,
      Array.from({ length: an + 1 }, (_, i) => [i === an ? 0.03 : 0.11, (i / an) * 1.3]),
      low ? 5 : 8,
      { mode: 4, amp: (h) => 3.5 + h * 1.5, ph, lean: [s * 0.95, 0] },
    );
  const eye = (ex, ey, w, h, c) =>
    L.tris(
      c,
      [
        [x + ex - w, y + ey - h, z + 0.31],
        [x + ex + w, y + ey - h, z + 0.31],
        [x + ex + w, y + ey + h, z + 0.31],
        [x + ex - w, y + ey - h, z + 0.31],
        [x + ex + w, y + ey + h, z + 0.31],
        [x + ex - w, y + ey + h, z + 0.31],
      ],
      [4, y + ey - y, ph],
      [x, y, z],
    );
  eye(-0.12, 4.5, 0.06, 0.08, '#fff7e6');
  eye(0.12, 4.5, 0.06, 0.08, '#fff7e6');
  eye(-0.12, 4.48, 0.025, 0.035, '#1c1e20');
  eye(0.12, 4.48, 0.025, 0.035, '#1c1e20');
  eye(0, 4.15, 0.16, 0.03, '#1c1e20');
  for (let i = 0; i < (low ? 4 : 8); i++) {
    const a = (i / (low ? 4 : 8)) * PI * 2;
    L.tris(
      '#f3c843',
      [
        [x + Math.cos(a) * 0.1, y + H, z + Math.sin(a) * 0.1],
        [x + Math.cos(a + 0.5) * 0.1, y + H, z + Math.sin(a + 0.5) * 0.1],
        [x + Math.cos(a + 0.25) * 0.3, y + H + 0.45, z + Math.sin(a + 0.25) * 0.3],
      ],
      [4, (p) => p[1] - y, ph],
      [x, y, z],
    );
  }
}

// ---------------------------------------------------------------- bigger pieces of this part
function cart(q) {
  const G = '#22423a';
  q.rbox(G, 0, 0.32, 0, 1.7, 0.58, 0.9, 0.03);
  q.box(WOOD, 0, 0.9, 0.04, 1.86, 0.045, 1.06, 0, 0, 0, 0.012);
  bx(q, '#1a332c', 0, 0.3, 0, 1.6, 0.03, 0.8);
  bx(q, '#d99a4e', 0, 0.86, 0.455, 1.7, 0.04, 0.012);
  for (const s of [-1, 1]) {
    torus(q, '#1c1e20', s * 0.93, 0.32, -0.05, 0.3, 0.022, false, PI / 2, 6, 24);
    q.cyl('#c9cdd0', s * 0.93, 0.275, -0.05, 0.05, 0.09, 0.05, 10, 0, 0, PI / 2);
    for (let i = 0; i < (LOW ? 4 : 8); i++) {
      const a = (i * PI) / (LOW ? 2 : 4);
      q.bar('#c9cdd0', [s * 0.93, 0.32, -0.05], [s * 0.93, 0.32 + Math.sin(a) * 0.29, -0.05 + Math.cos(a) * 0.29], 0.006, 3);
    }
  }
  bx(q, DARK, 0, 0, 0.36, 0.06, 0.32, 0.06);
  q.tube(
    STEEL,
    [
      [-0.7, 0.8, -0.45],
      [-0.7, 0.98, -0.62],
      [0.7, 0.98, -0.62],
      [0.7, 0.8, -0.45],
    ],
    0.016,
    { seg: 6, steps: 10 },
  );
  // the machine, the grinder, cups, jars
  q.rbox('#c9cdd0', 0.35, 0.945, -0.05, 0.62, 0.4, 0.42, 0.03);
  q.rbox('#22262b', 0.35, 0.945, 0.165, 0.56, 0.06, 0.05, 0.01);
  bx(q, '#22262b', 0.35, 1.2, 0.162, 0.5, 0.1, 0.006);
  for (const gx of [0.2, 0.5]) {
    q.cyl('#8b9195', gx, 1.1, 0.19, 0.035, 0.05, 0.035, 10);
    q.bar('#1c1e20', [gx, 1.105, 0.2], [gx + 0.02, 1.09, 0.36], 0.012, 5);
  }
  if (!LOW) {
    q.bar('#c9cdd0', [0.66, 1.25, 0.1], [0.72, 1.02, 0.2], 0.007, 4);
    for (let i = 0; i < 6; i++)
      q.lathe(
        '#f4f1e8',
        [
          [0.025, 0],
          [0.036, 0.055],
          [0.034, 0.055],
          [0.024, 0.004],
        ],
        0.16 + (i % 3) * 0.085,
        1.345,
        -0.1 + Math.floor(i / 3) * 0.085,
        { seg: 8 },
      );
    for (const k of [0, 1, 2]) {
      q.cyl(['#ff5a4a', '#f3c843', '#58e6c0'][k], 0.53 + k * 0.035, 1.235, 0.166, 0.008, 0.004, 0.008, 6, 0, PI / 2);
    }
  }
  q.cyl('#22262b', -0.3, 0.945, -0.1, 0.07, 0.22, 0.08, 12);
  q.cyl('#b9d4dc', -0.3, 1.165, -0.1, 0.05, 0.14, 0.085, 12);
  q.cyl('#22262b', -0.3, 1.305, -0.1, 0.088, 0.012, 0.088, 12);
  q.cyl('#f4f1e8', -0.62, 0.945, 0.25, 0.045, 0.22, 0.04, 10);
  q.cyl('#cfe3ea', -0.62, 0.945, -0.15, 0.06, 0.13, 0.06, 10);
  q.cyl('#d9a441', -0.62, 0.949, -0.15, 0.054, 0.05, 0.054, 8);
  q.rbox('#22262b', -0.05, 0.945, 0.3, 0.09, 0.02, 0.15, 0.006);
  bx(q, '#58b4e6', -0.05, 0.9655, 0.3, 0.07, 0.001, 0.11);
  if (!LOW) {
    tray(q, '#8b6b4a', -0.3, 0.945, 0.3, 0.3, 0.2, 0.025);
    for (let i = 0; i < 4; i++)
      q.ball('#d99a4e', -0.38 + (i % 2) * 0.16, 0.975, 0.26 + Math.floor(i / 2) * 0.09, [0.05, 0.028, 0.035], 6, 0.5);
  }
}
function amp(q) {
  q.rbox('#1f2124', 0, 0.02, 0, 0.5, 0.52, 0.3, 0.025);
  bx(q, '#3d4043', 0, 0.06, 0.151, 0.42, 0.36, 0.004);
  bx(q, '#b9bec2', 0, 0.44, 0.152, 0.44, 0.06, 0.004);
  for (let i = 0; i < 5; i++) q.cyl(i === 4 ? '#c8392f' : '#1c1e20', -0.16 + i * 0.08, 0.47, 0.158, 0.014, 0.012, 0.012, 8, 0, PI / 2);
  for (const [sx, sz] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ])
    bx(q, DARK, sx * 0.2, 0, sz * 0.1, 0.06, 0.02, 0.06);
  if (!LOW) {
    q.tube(
      DARK,
      [
        [-0.1, 0.54, 0],
        [-0.08, 0.59, 0],
        [0.08, 0.59, 0],
        [0.1, 0.54, 0],
      ],
      0.012,
      { seg: 5, steps: 8 },
    );
    q.cyl('#55585b', 0, 0.24, 0.155, 0.15, 0.004, 0.15, 18, 0, PI / 2);
    q.cyl('#2a2c2f', 0, 0.24, 0.158, 0.06, 0.004, 0.06, 12, 0, PI / 2);
  }
}
function mic(q) {
  for (let i = 0; i < 3; i++) q.bar(DARK, [0, 0.28, 0], [Math.sin(i * 2.094) * 0.3, 0.01, Math.cos(i * 2.094) * 0.3], 0.009, 4);
  q.bar('#c9cdd0', [0, 0.26, 0], [0, 1.4, 0], 0.01, 6);
  q.bar('#c9cdd0', [0.02, 1.38, -0.02], [-0.02, 1.5, 0.3], 0.007, 5);
  q.cyl('#1c1e20', -0.02, 1.47, 0.3, 0.017, 0.11, 0.014, 8, 0, 1.2);
  q.ball('#8b9195', -0.02, 1.547, 0.36, 0.028, 8);
}
function guitar(q) {
  for (const s of [-1, 1]) q.bar(DARK, [s * 0.02, 0.62, -0.05], [s * 0.2, 0.01, 0.08], 0.008, 4);
  q.bar(DARK, [0, 0.62, -0.05], [0, 0.01, -0.26], 0.008, 4);
  q.bar(DARK, [0, 0.62, -0.05], [0, 1.02, -0.1], 0.008, 4);
  bx(q, DARK, 0, 0.16, 0.07, 0.3, 0.02, 0.06);
  q.ball('#c98a3c', 0, 0.38, 0.05, [0.19, 0.2, 0.05], 14, 0, -0.1);
  q.ball('#c98a3c', 0, 0.63, 0.027, [0.145, 0.15, 0.048], 14, 0, -0.1);
  q.cyl('#2a1a10', 0, 0.5, 0.086, 0.045, 0.006, 0.045, 12, 0, PI / 2 - 0.1);
  q.box('#5a3a22', 0, 0.72, 0.02, 0.05, 0.52, 0.022, 0, -0.1, 0, 0);
  q.box('#3a2414', 0, 1.22, -0.03, 0.065, 0.15, 0.02, 0, -0.1, 0, 0);
  bx(q, '#f4efe3', 0, 0.3, 0.098, 0.09, 0.012, 0.012);
  if (!LOW)
    for (let i = 0; i < 6; i++)
      q.cyl('#c9cdd0', (i % 2 ? 1 : -1) * 0.04, 1.24 + Math.floor(i / 2) * 0.04, -0.03, 0.007, 0.012, 0.007, 5, 0, 0, PI / 2);
}
function gcase(q) {
  q.rbox('#1d1d1f', 0, 0, 0, 1.08, 0.09, 0.42, 0.03);
  bx(q, '#8b1e2b', 0, 0.06, 0, 1.0, 0.032, 0.34);
  q.rbox('#1d1d1f', 0, 0.28, -0.3, 1.08, 0.06, 0.42, 0.025, 0, 1.15, 0);
  bx(q, '#8b1e2b', 0, 0.3, -0.268, 1.0, 0.01, 0.34, 0, 1.15, 0);
  const n = LOW ? 5 : 16;
  for (let i = 0; i < n; i++)
    q.cyl(
      i % 3 ? '#d9b44a' : '#c9cdd0',
      -0.4 + rnd(0.8),
      0.092 + (i % 2) * 0.003,
      -0.12 + rnd(0.24),
      0.012 + (i % 2) * 0.002,
      0.002,
      0.013,
      8,
    );
  bx(q, '#3d8fb0', 0.2, 0.093, 0.02, 0.13, 0.001, 0.065, 0.4);
  bx(q, '#c85a6a', -0.15, 0.093, -0.05, 0.13, 0.001, 0.065, -0.7);
  bx(q, '#7fae4a', 0.32, 0.094, -0.08, 0.13, 0.001, 0.065, 1.1);
}
function rig(q) {
  for (const s of [-1, 1]) {
    q.box('#2f6fb0', s * 0.62, 0, 0, 0.06, 2.3, 0.06, 0, 0, 0, 0.006);
    bx(q, '#2f6fb0', s * 0.62, 0, 0, 0.08, 0.05, 1.0);
    q.bar('#2f6fb0', [s * 0.62, 0.9, 0], [s * 0.62, 0.04, 0.46], 0.02, 4);
    q.bar('#2f6fb0', [s * 0.62, 0.9, 0], [s * 0.62, 0.04, -0.46], 0.02, 4);
  }
  q.cyl('#c9cdd0', 0, 2.22, 0, 0.017, 1.3, 0.017, 8, 0, 0, PI / 2);
  q.box(PLY, 0, 1.95, 0, 0.7, 0.16, 0.04);
  [
    ['#e2445c', -0.25, 0.05],
    ['#f3c843', -0.08, 0.1],
    ['#7fae4a', 0.1, 0.04],
    ['#3fa7d6', 0.26, 0.09],
  ].forEach(([c, hx, hy]) => q.ball(c, hx, 1.95 + hy, 0.025, [0.035, 0.025, 0.02], 6));
  q.rbox('#2f6fb0', 0, 0, 0.1, 1.05, 0.1, 0.9, 0.035);
  bx(q, DARK, 0, 0.1, 0.1, 0.05, 0.002, 0.9);
}
/** Hopscotch painted on the floor. Hop through it square by square and somebody notices. */
function hop(D, K, x0, z0) {
  const { b, ctx } = D,
    y = K.Y0,
    C = ['#f0a8b8', '#f3c843', '#9bd0c4', '#c9b8e6', '#f4b183', '#a9d08e', '#8fc3e8', '#f6d55c', '#e7a0c4'],
    S = 0.62,
    Q = [
      [0, 0],
      [1, 0],
      [2, 0],
      [3, -0.5],
      [3, 0.5],
      [4, 0],
      [5, -0.5],
      [5, 0.5],
      [6, 0],
    ].map(([i, j]) => [x0 + i * S, z0 + j * S]);
  Q.forEach(([x, z], i) => {
    bx(b, '#f4f1e8', x, y, z, S, 0.002, S);
    bx(b, C[i], x, y + 0.0015, z, S - 0.07, 0.002, S - 0.07);
    if (!LOW)
      for (let k = 0; k <= i; k++)
        b.cyl('#3a3f44', x - 0.18 + (k % 3) * 0.18, y + 0.003, z - 0.18 + Math.floor(k / 3) * 0.18, 0.04, 0.002, 0.04, 8);
  });
  b.raw(new T.CircleGeometry(S * 0.75, LOW ? 8 : 20, -PI / 2, PI), '#f4f1e8', A(x0 + 6.5 * S, y + 0.002, z0, 0, -PI / 2));
  const ROW = [0, 1, 2, 3, 3, 4, 5, 5, 6];
  let at = 0,
    t0 = 0,
    done = 0;
  D.alive(x0 + 2, z0, 9, (dt, d, t, P) => {
    if (P.y > 0.6 || t < done) return;
    const k = Q.findIndex(([x, z]) => Math.abs(P.x - x) < S / 2 && Math.abs(P.z - z) < S / 2);
    if (k < 0) return;
    const r = ROW[k];
    if (r === 0) {
      at = 1;
      t0 = t;
      return;
    }
    if (!at || t - t0 > 14 || r > at) {
      at = 0;
      return;
    }
    if (r === at) at++;
    if (at === 7) {
      at = 0;
      done = t + 20;
      ctx.ui?.toast?.(
        pick([
          'Nine squares, no cracks stepped on. Still got it.',
          'Clean run. A first year gives you a slow clap.',
          'You hop the whole thing with a laptop bag. Core strength.',
        ]),
        3.6,
      );
    }
  });
}
export { rig, hop };
