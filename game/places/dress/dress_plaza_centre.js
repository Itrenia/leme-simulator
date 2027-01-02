// Round the Campus Centre and building 3: the model show, the strip beside the covered walk, the dance crew, the games lawn, the film court.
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
  CARD,
  rnd,
  pick,
  bx,
  frame,
  tent,
  table,
  stool,
  crate,
  carton,
  plinth,
  wet,
  parasol,
} from './dress_plaza_kit.js';
import { banner, board, pennant } from './dress_plaza_fair.js';

export default async function centre(D, K) {
  const { ctx, b, low } = D,
    { L, put, count } = K,
    U = ctx.U;
  D.stock('plinth', plinth);
  D.stock('wet', wet);
  D.stock('stoolc', (q) => stool(q, '#e0b424'));
  D.stock('table', (q) => table(q));
  D.stock('crate_y', (q) => crate(q, '#e0b424'));
  // a tall narrow flag on a bent pole: the cloth is in the live mesh
  D.stock('flag', (q) => {
    for (let i = 0; i < 2; i++) bx(q, DARK, 0, 0, 0, 0.46, 0.022, 0.05, (i * PI) / 2);
    q.cyl('#3a3f44', 0, 0.02, 0, 0.11, 0.05, 0.1, 10);
    q.bar(ALU, [0, 0.05, 0], [0, 2.9, 0], 0.014, 6);
    q.bar(ALU, [0, 2.9, 0], [0.16, 3.3, 0], 0.011, 5);
    q.bar(ALU, [0.16, 3.3, 0], [0.5, 3.46, 0], 0.008, 5);
  });
  const flag = (x, z, ry, col, fit = 0.2) => {
    const cell = 'white';
    if (!put('flag', x, z, ry, { solid: [0.25, 0.25, 2.2], fit })) return;
    const c = Math.cos(ry),
      s = Math.sin(ry),
      w = 0.62;
    L.panel(cell, x + c * (w / 2 + 0.012), 0.55, z - s * (w / 2 + 0.012), w, 2.85, ry, {
      nx: low ? 1 : 2,
      ny: low ? 4 : 9,
      mode: 1,
      amp: 0.1,
      hold: (u) => u,
      color: col,
      taper: (q) => 0.55 + 0.45 * Math.sin((Math.min(1, q * 1.25) * PI) / 2) - (0.25 * Math.max(0, q - 0.85)) / 0.15,
    });
  };

  // ================================================================ the model show north of the Campus Centre
  {
    const X = 4.3,
      W = -PI / 2,
      Z = [-15.4, -17.6, -19.8, -22.0];
    D.stock('model0', (q) => {
      bx(q, '#8f8a80', 0, 0, 0, 0.42, 0.012, 0.42);
      const n = LOW ? 8 : 22,
        h = 0.62 / n;
      for (let i = 0; i < n; i++) {
        const k = i / n,
          w = 0.2 - 0.07 * k;
        bx(q, i % 4 === 3 ? '#d9d4c4' : '#f6f4ee', 0, 0.012 + i * h, 0, w, h * 0.62, w, k * 1.9);
      }
      bx(q, '#c9c4b4', 0, 0.012, 0, 0.03, 0.63, 0.03);
      if (!LOW)
        for (let i = 0; i < 5; i++) bx(q, i % 2 ? '#c8392f' : '#22262b', -0.15 + rnd(0.3), 0.012, 0.13 + rnd(0.05), 0.006, 0.028, 0.006);
    });
    D.stock('model1', (q) => {
      q.box(PLY, 0, 0, 0, 0.46, 0.016, 0.46);
      const n = LOW ? 3 : 7;
      for (let i = 0; i < n; i++) {
        const R = 0.205 - i * (0.15 / n),
          pts = [];
        for (let k = 0; k < (LOW ? 8 : 20); k++) {
          const a = (k / (LOW ? 8 : 20)) * PI * 2,
            r = R * (1 + 0.22 * Math.sin(2 * a + i * 0.5) + 0.1 * Math.cos(3 * a + 1));
          pts.push([Math.cos(a) * r + i * 0.008, Math.sin(a) * r - i * 0.006]);
        }
        q.prism(i % 2 ? '#c69c6d' : '#b98d5a', pts, 0, 0.016 + i * 0.012, 0, 0.012, { bevel: 0 });
      }
      const y = 0.016 + n * 0.012;
      bx(q, WHITE, 0.03, y, -0.02, 0.05, 0.035, 0.03, 0.4);
      bx(q, WHITE, -0.02, y, 0.03, 0.03, 0.02, 0.06, 0.4);
      bx(q, WHITE, 0.07, y - 0.012, 0.05, 0.03, 0.045, 0.03, 0.9);
      if (!LOW)
        for (let i = 0; i < 9; i++)
          q.ball(
            '#5c9a45',
            Math.cos(i * 2.3) * (0.11 + (i % 3) * 0.03),
            0.05 + (i % 3) * 0.006,
            Math.sin(i * 2.3) * (0.11 + (i % 3) * 0.03),
            0.012,
            5,
          );
    });
    D.stock('model2', (q) => {
      q.cyl('#8f8a80', 0, 0, 0, 0.14, 0.02, 0.14, 16);
      q.cyl(PLY, 0, 0.02, 0, 0.012, 0.56, 0.008, 6);
      q.ball('#d9a441', 0, 0.585, 0, 0.014, 6);
    });
    D.stock('model3', (q) => {
      q.box(PLY, 0, 0, 0, 0.5, 0.016, 0.3);
      q.box(CARD, -0.17, 0.016, 0, 0.12, 0.3, 0.12);
      if (!LOW) for (let i = 0; i < 5; i++) bx(q, '#8f6d43', -0.17, 0.05 + i * 0.055, 0, 0.122, 0.004, 0.122);
      q.box(CARD, 0.05, 0.3, 0, 0.56, 0.03, 0.07, 0, 0, -0.09, 0);
      q.bar('#d8d8d0', [0.3, 0.29, 0], [0.3, 0.16, 0], 0.002, 3);
      q.box('#a8442c', 0.3, 0.115, 0, 0.1, 0.045, 0.05, 0.2);
      bx(q, WHITE, 0.1, 0.016, 0.1, 0.09, 0.001, 0.05, 0.3);
    });
    Z.forEach((z, i) => {
      if (put('plinth', X, z, 0, { solid: [0.5, 0.5, 1.0] })) put('model' + i, X, z, W + (i - 1.5) * 0.3, { y: 1.0, fit: 0 });
    });
    // the mobile on the third plinth turns in the wind
    {
      const x = X,
        z = Z[2],
        y = 1.0;
      for (const [h, r, sp, C] of [
        [0.56, 0.2, 0.9, ['#e2445c', '#f3c843']],
        [0.44, 0.14, -1.5, ['#2f8fb0', '#f4efe3']],
        [0.33, 0.09, 2.3, ['#7fae4a', '#e8641f']],
      ]) {
        L.box('#c9b48a', x, y + h, z, r * 2, 0.006, 0.006, [3, sp, 0], [x, y, z]);
        for (const s of [-1, 1]) {
          L.box('#d8d8d0', x + s * r, y + h - 0.035, z, 0.002, 0.07, 0.002, [3, sp, 0], [x, y, z]);
          L.box(C[s > 0 ? 0 : 1], x + s * r, y + h - 0.1, z, 0.07, 0.07, 0.003, [3, sp, 0], [x, y, z]);
        }
      }
    }
    D.stock('pinup', (q) => {
      q.box('#f4f2ec', 0, 0.38, 0, 1.3, 1.5, 0.045, 0, 0, 0, 0.006);
      for (const y of [0.355, 1.88]) bx(q, ALU, 0, y, 0, 1.34, 0.025, 0.055);
      for (const s of [-1, 1]) {
        bx(q, ALU, s * 0.66, 0.06, 0, 0.03, 1.845, 0.05);
        bx(q, DARK, s * 0.66, 0.04, 0, 0.05, 0.025, 0.5);
        for (const k of [-1, 1]) q.cyl('#1c1e20', s * 0.66 - 0.012, 0, k * 0.22, 0.022, 0.024, 0.022, 8, 0, 0, PI / 2);
      }
      if (!LOW) {
        for (const [px, py, w, h] of [
          [-0.3, 1.2, 0.42, 0.3],
          [0.25, 1.35, 0.3, 0.42],
          [0.2, 0.75, 0.5, 0.35],
        ]) {
          bx(q, '#fbfaf5', px, py - h / 2, -0.0235, w, h, 0.001);
          q.ball('#c8392f', px - w / 2 + 0.02, py + h / 2 - 0.02, -0.027, 0.006, 4);
          q.ball('#c8392f', px + w / 2 - 0.02, py + h / 2 - 0.02, -0.027, 0.006, 4);
        }
      }
    });
    [
      [
        7.5,
        -16.5,
        [
          ['plan', -0.36, 1.2, 0.44, 0.44],
          ['sect', 0.24, 1.36, 0.72, 0.36],
          ['crit', 0.28, 0.98, 0.56, 0.28],
          ['p1', -0.36, 0.68, 0.36, 0.36],
        ],
      ],
      [
        7.5,
        -19.7,
        [
          ['sect', -0.2, 1.4, 0.8, 0.4],
          ['plan', 0.36, 0.86, 0.44, 0.44],
          ['p0', -0.34, 0.86, 0.36, 0.36],
          ['plan', -0.34, 0.45, 0.34, 0.34],
        ],
      ],
    ].forEach(([x, z, S]) => {
      if (!put('pinup', x, z, W, { solid: [1.34, 0.5, 1.9] })) return;
      const F = frame(x, z, W);
      for (const [cell, lx, y, w, h] of S) {
        const p = F(lx, 0.0245);
        L.panel(cell, p[0], y, p[1], w, h, W, { one: true });
      }
    });
    D.stock('fragile', (q) => {
      q.box(PLY, 0, 0.03, 0, 0.72, 0.5, 0.52);
      for (const s of [-1, 1]) {
        bx(q, WOOD, s * 0.3, 0.03, 0.265, 0.07, 0.5, 0.014);
        bx(q, WOOD, s * 0.3, 0.03, -0.265, 0.07, 0.5, 0.014);
        bx(q, WOOD, s * 0.3, 0, 0, 0.09, 0.03, 0.52);
      }
      bx(q, WOOD, 0, 0.53, 0, 0.74, 0.016, 0.54);
      if (!LOW)
        for (const s of [-1, 1])
          q.tube(
            '#d8d0b8',
            [
              [s * 0.365, 0.36, -0.1],
              [s * 0.41, 0.3, 0],
              [s * 0.365, 0.36, 0.1],
            ],
            0.008,
            { seg: 4, steps: 6 },
          );
    });
    for (const [x, z, r] of [
      [7.7, -14.6, W + 0.2],
      [8.6, -14.5, W - 0.5],
    ])
      if (put('fragile', x, z, r, { solid: [0.74, 0.54, 0.55], fit: 0 })) {
        const p = frame(x, z, r)(0, 0.262);
        L.panel('frag', p[0], 0.12, p[1], 0.34, 0.34, r, { one: true });
      }
    if (put('stoolc', 6.3, -21.4, 0.4, { solid: [0.3, 0.3, 0.44] }))
      ctx.person({
        at: [6.3, 0, -21.4],
        h: W,
        pose: 'sit',
        seat: 0.455,
        name: 'Shu Fen, Year 2',
        lines: [
          'Look only, do not breathe on it. The glue is still thinking.',
          'That tower took three nights. The brick test took four seconds.',
          'If the prof asks, the lean is intentional.',
        ],
        hours: [9.5, 18.5],
      });
    if (put('rollup', 5.6, -24.6, PI + 0.5, { fit: 0 })) banner(L, 'r0', 5.6, -24.6, PI + 0.5);
    flag(5.5, -14.3, -0.6, '#2f8f83');
    flag(3.75, -23.5, -0.9, '#f5b63c');
    put('manhole', 1.2, -27.5, 0.4, { fit: 0, y: K.Y0 });
    put('cover', -1.4, -41, 0, { fit: 0, y: K.Y0 });
    put('hydrant', 4.5, -24.9, 0.2, { solid: [0.3, 0.3, 0.75] });
  }
  // ---- the way north to the Fab Lab: bunting along the kerb of the big planter, boards between
  {
    const X = 3.85,
      Z = [-27.2, -39, -50.8],
      C = ['#2f8f83', '#f5b63c', '#e2445c'];
    Z.forEach((z, i) => put('pole', X, z, 0, { solid: [0.3, 0.3, 2.2], fit: 0.2 }) && pennant(L, X, z, 4.2, 2.6 + i * 0.5, C[i]));
    for (let i = 0; i < 2; i++) L.bunting([X, 4.2, Z[i]], [X, 4.2, Z[i + 1]], 0.7, ['#2f8f83', '#f5b63c', '#f4efe3', '#e2445c', '#14323f']);
    for (const [z, cell, r] of [
      [-31.5, 'p2', -PI / 2 + 0.2],
      [-34.2, 'p3', -PI / 2 - 0.25],
      [-45.6, 'p0', -PI / 2 + 0.15],
    ])
      if (put('aframe', X + 0.1, z, r, { solid: [0.6, 0.55, 0.9], fit: 0.3 })) board(L, cell, X + 0.1, z, r, true);
    if (put('rollup', X + 0.15, -42.6, -PI / 2, { fit: 0 })) banner(L, 'r1', X + 0.15, -42.6, -PI / 2);
    put('crate_g', X + 0.2, -47.4, 0.3, { solid: [0.36, 0.36, 0.27], fit: 0.2 });
    put('cone', X - 0.1, -36.6, 0.2, { fit: 0 });
  }
  count('models');
  await D.breath();

  // ================================================================ the paved strip between the roof of the covered walk and the glass of building 3
  {
    const Wl = (s, o) => [13.31 + 0.5897 * s - 0.8075 * o, -10.96 - 0.8075 * s - 0.5897 * o],
      RW = -2.2015;
    D.stock('brolly', (q) => {
      for (const s of [-1, 1]) {
        bx(q, STEEL, s * 0.5, 0, 0, 0.03, 0.62, 0.3);
        bx(q, STEEL, 0, 0.3 + s * 0.28, 0.14, 1.0, 0.025, 0.02);
        bx(q, STEEL, 0, 0.3 + s * 0.28, -0.14, 1.0, 0.025, 0.02);
      }
      bx(q, DARK, 0, 0, 0, 1.0, 0.03, 0.3);
      const C = ['#2f6fb0', '#22262b', '#c8392f', '#e0b424', '#3f8f5a', '#22262b', '#7a1f45'];
      for (let i = 0; i < (LOW ? 4 : 7); i++) {
        const x = -0.39 + i * 0.13,
          z = i % 2 ? 0.05 : -0.05,
          t = ((i % 3) - 1) * 0.06;
        q.lathe(
          C[i],
          [
            [0.01, 0.04],
            [0.036, 0.3],
            [0.03, 0.68],
            [0.012, 0.82],
          ],
          x,
          0,
          z,
          { seg: 7, rz: t },
        );
        q.bar(DARK, [x - t * 0.8, 0.8, z], [x - t * 0.95, 0.97, z], 0.007, 4);
        if (!LOW) torus(q, i % 2 ? WOOD : DARK, x - t * 0.95, 1.0, z, 0.03, 0.008, false, i, 4, 8);
      }
      bx(q, STEEL, 0.58, 0, 0, 0.025, 1.45, 0.025);
      bx(q, WHITE, 0.58, 1.1, 0.014, 0.36, 0.36, 0.006);
    });
    let p = Wl(11.5, 0.55);
    put('brolly', p[0], p[1], RW, { solid: [1.2, 0.34, 1.0], fit: 0 });
    {
      const q = frame(p[0], p[1], RW)(0.58, 0.018);
      L.panel('w2', q[0], 1.115, q[1], 0.33, 0.33, RW, { one: true });
    }
    // parcels left "with anybody" and the hand truck that brought them
    D.stock('parcels', (q) => {
      carton(q, 0, 0, 0, 0.6, 0.4, 0.45, 0.1);
      carton(q, 0.55, 0, 0.05, 0.45, 0.3, 0.4, -0.2);
      carton(q, 0.05, 0.4, 0, 0.45, 0.32, 0.36, -0.15);
      carton(q, -0.6, 0, 0.1, 0.5, 0.5, 0.5, 0.25, '#c7a36f');
      carton(q, 0.5, 0.3, 0.05, 0.36, 0.2, 0.3, 0.4, '#a9814f');
      if (!LOW) {
        q.rbox('#d9dde0', -0.55, 0.5, 0.1, 0.36, 0.07, 0.28, 0.03, 0.5);
        q.rbox('#4a4f55', 0.1, 0.72, 0.02, 0.3, 0.06, 0.24, 0.025, -0.4);
        q.cyl(CARD, 1.0, 0, -0.1, 0.05, 0.9, 0.05, 8, 0, 0.1, 0.12);
      }
    });
    p = Wl(19, 0.55);
    put('parcels', p[0], p[1], RW, { solid: [1.7, 0.6, 0.72], fit: 0 });
    {
      const F = frame(p[0], p[1], RW);
      let q = F(0.02, 0.235);
      L.panel('ship', q[0], 0.08, q[1], 0.26, 0.26, RW + 0.1, { one: true });
      q = F(-0.62, 0.36);
      L.panel('ship', q[0], 0.14, q[1], 0.26, 0.26, RW + 0.25, { one: true });
    }
    {
      const q = fresh();
      for (const s of [-1, 1]) {
        torus(q, '#1c1e20', s * 0.24, 0.12, -0.2, 0.1, 0.022, false, PI / 2, 5, 14);
        q.cyl('#c9cdd0', s * 0.24, 0.08, -0.2, 0.05, 0.03, 0.05, 8, 0, 0, PI / 2);
        q.bar('#2f6fb0', [s * 0.19, 0.03, 0.14], [s * 0.19, 0.12, -0.18], 0.014, 5);
        q.bar('#2f6fb0', [s * 0.19, 0.12, -0.18], [s * 0.19, 1.14, -0.3], 0.014, 5);
      }
      q.box('#3d4347', 0, 0.02, 0.06, 0.46, 0.012, 0.3);
      for (const y of [0.4, 0.78, 1.14])
        q.bar('#2f6fb0', [-0.19, y, -0.18 - (y - 0.12) * 0.118], [0.19, y, -0.18 - (y - 0.12) * 0.118], 0.012, 5);
      q.cyl('#1c1e20', 0, 1.14, -0.3, 0.02, 0.2, 0.02, 6, 0, 0, PI / 2);
      carton(q, 0, 0.035, 0.04, 0.4, 0.34, 0.3, 0.05);
      carton(q, 0.01, 0.375, 0.02, 0.36, 0.28, 0.28, -0.08, '#c7a36f');
      carton(q, 0, 0.655, 0, 0.3, 0.22, 0.24, 0.12);
      const m = q.mesh(D.mat);
      m.name = 'plaza truck';
      m.castShadow = false;
      p = Wl(21.2, 1.1);
      K.far(m, p[0], p[1], 0, 22);
      ctx.pushable({ mesh: m, at: [p[0], 0, p[1]], r: RW + 0.5, mass: 14, size: [0.5, 1.15, 0.5], name: 'Hand truck', stuff: 'metal' });
    }
    // the cleaner's trolley, mid job
    D.stock('janitor', (q) => {
      q.box('#8b9195', 0, 0.14, 0, 1.1, 0.04, 0.5);
      for (const [sx, sz] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        q.cyl('#1c1e20', sx * 0.48, 0.02, sz * 0.2, 0.05, 0.03, 0.05, 8, 0, 0, PI / 2);
        bx(q, STEEL, sx * 0.48, 0.09, sz * 0.2, 0.03, 0.06, 0.03);
        bx(q, '#8b9195', sx * 0.52, 0.18, sz * 0.22, 0.03, 0.86, 0.03);
      }
      q.box('#8b9195', 0.14, 0.56, 0, 0.8, 0.03, 0.46);
      q.box('#8b9195', 0.14, 1.0, 0, 0.8, 0.03, 0.46);
      q.rbox('#e0b424', -0.4, 0.2, 0, 0.3, 0.74, 0.44, 0.05);
      bx(q, DARK, -0.4, 0.94, 0, 0.32, 0.02, 0.46);
      q.rbox('#e0b424', 0.25, 0.18, 0, 0.36, 0.26, 0.3, 0.03);
      q.rbox('#c8392f', 0.36, 0.44, 0, 0.14, 0.1, 0.28, 0.02);
      q.bar(WOOD, [0.2, 0.3, 0.05], [0.12, 1.55, 0.12], 0.013, 6);
      q.bar('#2f6fb0', [0.52, 0.2, -0.26], [0.56, 1.6, -0.27], 0.012, 6);
      bx(q, '#3d6b9a', 0.52, 0.16, -0.26, 0.3, 0.05, 0.06);
      if (!LOW) {
        for (let i = 0; i < 4; i++) {
          q.cyl(['#2f8fb0', '#f4efe3', '#7fae4a', '#e2445c'][i], -0.08 + i * 0.13, 0.59, 0.1, 0.035, 0.2, 0.035, 8);
          q.cyl(WHITE, -0.08 + i * 0.13, 0.79, 0.1, 0.014, 0.05, 0.012, 6);
        }
        for (let i = 0; i < 3; i++) q.cyl('#f4f1e8', 0.0 + i * 0.13, 1.03, -0.06, 0.055, 0.1, 0.055, 10);
        q.towel('#e8e2cf', 0.3, 1.035, 0.235, 0.3, 0.22, 0.05);
      }
    });
    p = Wl(27, 0.7);
    put('janitor', p[0], p[1], RW + 0.15, { solid: [1.15, 0.55, 1.05], fit: 0 });
    p = Wl(25.2, 1.9);
    put('wet', p[0], p[1], RW + 0.4, { fit: 0 });
    {
      const s = Math.sin(RW + 0.4),
        c = Math.cos(RW + 0.4);
      for (const k of [0, 1]) {
        const r = RW + 0.4 + k * PI,
          d = 0.145;
        L.panel('w1', p[0] + (k ? -1 : 1) * s * d, 0.23, p[1] + (k ? -1 : 1) * c * d, 0.24, 0.24, r, { tilt: 0.3, one: true });
      }
    }
    p = Wl(33.5, 0.55);
    put('wheelie', p[0], p[1], RW, { solid: [0.54, 0.62, 0.98], fit: 0 });
    p = Wl(36.2, 0.7);
    if (put('rollup', p[0], p[1], RW + 0.25, { fit: 0 })) banner(L, 'r5', p[0], p[1], RW + 0.25);
    p = Wl(37.4, 0.7);
    flag(p[0], p[1], RW + 1.2, '#e2445c', 0);
    p = Wl(31, 0.4);
    put('cover', p[0], p[1], RW, { fit: 0, y: K.Y0 });
    p = Wl(16, 1.9);
    put('manhole', p[0], p[1], 0, { fit: 0, y: K.Y0 });
    // bot 07 runs up and down the strip. It is drawn in the live mesh; here is the thing one bumps into
    {
      const a = Wl(12.5, 2.7),
        e = Wl(43, 2.9),
        tv = [e[0] - a[0], 0, e[1] - a[1]],
        ry = Math.atan2(tv[0], tv[2]),
        sp = 0.085,
        k = [7, sp, 0],
        F = frame(a[0], a[1], ry),
        bb = (c, lx, y, lz, w, h, d, g = 0) => {
          const q = F(lx, lz);
          L.box(c, q[0], y, q[1], w, h, d, k, tv, g, ry);
        };
      bb('#eceae4', 0, 0.37, 0, 0.5, 0.42, 0.72);
      bb('#2a2e33', 0, 0.6, 0, 0.52, 0.05, 0.74);
      bb('#f5873a', 0, 0.2, 0, 0.51, 0.05, 0.73);
      for (const s of [-1, 1]) for (const z of [-0.26, 0, 0.26]) bb('#1c1e20', s * 0.24, 0.08, z, 0.07, 0.16, 0.16);
      for (const s of [-1, 1]) {
        bb('#7fe0c0', -0.12, 0.47, s * 0.363, 0.07, 0.04, 0.006, 1.4);
        bb('#7fe0c0', 0.12, 0.47, s * 0.363, 0.07, 0.04, 0.006, 1.4);
      }
      bb('#c9cdd0', 0.2, 0.95, -0.3, 0.008, 0.66, 0.008);
      bb('#f5873a', 0.2, 1.22, -0.23, 0.006, 0.1, 0.14);
      for (const s of [-1, 1]) {
        const q = F(s * 0.253, 0);
        L.panel('w4', q[0], 0.25, q[1], 0.3, 0.3, ry + (s * PI) / 2, { mode: 7, amp: sp, ph: 0, pivot: tv, one: true });
      }
      const sol = ctx.rbox(a[0], a[1], 0.52, 0.74, ry, 0, 0.66),
        c = Math.cos(ry),
        s = Math.sin(ry),
        C = [
          [-0.26, -0.37],
          [0.26, -0.37],
          [0.26, 0.37],
          [-0.26, 0.37],
        ];
      D.alive(a[0] + tv[0] / 2, a[1] + tv[2] / 2, 70, () => {
        const u = 0.5 - 0.5 * Math.cos(U.time.value * sp),
          x = a[0] + tv[0] * u,
          z = a[1] + tv[2] * u;
        ctx.moveSolid(
          sol,
          C.map(([px, pz]) => [x + c * px + s * pz, z - s * px + c * pz]),
        );
      });
    }
  }
  count('strip');
  await D.breath();

  // ================================================================ south of building 3, along the spine: the dance crew at the glass, the charging table
  {
    const zS = (x) => 4.65 + 0.086 * (x - 17.4),
      go = [11.5, 22.5];
    D.stock('boom', (q) => {
      q.rbox('#22262b', 0, 0.02, 0, 0.32, 0.62, 0.3, 0.05);
      for (const [y, r] of [
        [0.2, 0.11],
        [0.47, 0.075],
      ]) {
        q.cyl('#3d4347', 0, y, 0.151, r, 0.01, r, 16, 0, PI / 2);
        q.cyl('#15171a', 0, y, 0.157, r * 0.55, 0.01, r * 0.45, 12, 0, PI / 2);
        torus(q, '#e2445c', 0, y + 0.005, 0.158, r, 0.006, false, 0, 4, 16);
      }
      if (!LOW)
        q.tube(
          DARK,
          [
            [-0.1, 0.63, 0],
            [-0.08, 0.7, 0],
            [0.08, 0.7, 0],
            [0.1, 0.63, 0],
          ],
          0.012,
          { seg: 5, steps: 8 },
        );
      for (const s of [-1, 1]) bx(q, DARK, s * 0.11, 0, 0, 0.06, 0.02, 0.26);
    });
    D.stock('bags', (q) => {
      [
        ['#22262b', 0, 0, 0.2],
        ['#3d6b9a', 0.4, 0.12, -0.5],
        ['#c8392f', -0.38, -0.05, 0.9],
        ['#7fae4a', 0.15, 0.4, 1.6],
      ]
        .slice(0, LOW ? 2 : 4)
        .forEach(([c, x, z, r], i) => {
          q.rbox(c, x, 0, z, 0.3, 0.42 - i * 0.04, 0.2, 0.07, r, -0.25);
          if (!LOW) {
            q.rbox(c, x + Math.sin(r) * 0.1, 0.05, z + Math.cos(r) * 0.1, 0.2, 0.18, 0.06, 0.025, r, -0.25);
            bx(q, DARK, x, 0.36 - i * 0.04, z, 0.08, 0.05, 0.02, r);
          }
        });
      const C = ['#58b4e6', '#f4efe3', '#e2445c', '#58b4e6'];
      for (let i = 0; i < (LOW ? 2 : 4); i++) {
        q.cyl(C[i], -0.1 + i * 0.22, 0, 0.42 + (i % 2) * 0.1, 0.034, 0.2, 0.034, 8);
        q.cyl(WHITE, -0.1 + i * 0.22, 0.2, 0.42 + (i % 2) * 0.1, 0.016, 0.035, 0.016, 6);
      }
      if (!LOW) {
        for (let i = 0; i < 3; i++)
          for (const s of [-1, 1])
            q.rbox(pick(['#f4efe3', '#22262b', '#3d6b9a']), 0.7 + s * 0.06, 0, -0.1 + i * 0.3, 0.09, 0.07, 0.26, 0.025, 0.3 + i * 0.2);
        bx(q, '#9bd0c4', -0.5, 0.003, 0.5, 0.5, 0.012, 0.3, 0.3);
      }
    });
    D.stock('tripod', (q) => {
      for (let i = 0; i < 3; i++) q.bar(DARK, [0, 0.7, 0], [Math.sin(i * 2.094) * 0.32, 0.01, Math.cos(i * 2.094) * 0.32], 0.009, 4);
      q.bar(DARK, [0, 0.66, 0], [0, 1.32, 0], 0.008, 5);
      bx(q, DARK, 0, 1.32, 0, 0.04, 0.03, 0.03);
      q.rbox('#22262b', 0, 1.35, 0, 0.078, 0.158, 0.01, 0.004);
      bx(q, '#58b4e6', 0, 1.358, -0.0055, 0.066, 0.14, 0.001);
    });
    const dx = 35.6,
      z0 = zS(dx);
    put('boom', 31.7, zS(31.7) + 0.9, 2.2, { solid: [0.34, 0.32, 0.64], fit: 0 });
    put('bags', 30.6, zS(30.6) + 0.8, 0.4, { fit: 0 });
    put('tripod', dx, z0 + 0.8, 0, { fit: 0 });
    if (put('rollup', 39.9, zS(39.9) + 0.8, 0.35, { fit: 0 })) banner(L, 'r3', 39.9, zS(39.9) + 0.8, 0.35);
    const crew = [
      [
        dx - 2.1,
        z0 + 3.3,
        'Hui Min, Dance Jam',
        [
          'We use the glass as a mirror. The people inside think we are waving.',
          'Showcase is in two weeks. We have one and a half dances.',
          'Beginners welcome. Knees optional.',
        ],
      ],
      [
        dx,
        z0 + 2.5,
        'Ryan, Dance Jam',
        [
          'Five, six, seven, eight. Again, because of Arjun.',
          'Stand at the back if you are shy. Everybody starts at the back.',
          'The speaker is borrowed. Please do not ask from who.',
        ],
      ],
      [
        dx + 2.1,
        z0 + 3.3,
        'Arjun, Dance Jam',
        [
          'I am the reason we go again. I accept this.',
          'My left and their left are different lefts.',
          'Wait, was that the count or the lyrics?',
        ],
      ],
    ].map(([x, z, name, lines]) => {
      ctx.person({ at: [x, 0, z], h: PI, pose: 'dance', name, lines, hours: go });
      return ctx.people.at(-1);
    });
    D.alive(dx, z0 + 3, 45, () => {
      for (const o of crew) if (o.body?.p && o.body.p.dance !== 'runner') o.body.p.dance = 'runner';
    });
    // charging table: a high table, sockets, phones on short leads, stools
    D.stock('charge', (q) => {
      q.box(WOOD, 0, 1.02, 0, 1.7, 0.045, 0.6, 0, 0, 0, 0.01);
      for (const s of [-1, 1]) {
        for (const k of [-1, 1]) q.bar(DARK, [s * 0.74, 1.02, k * 0.22], [s * 0.78, 0.01, k * 0.26], 0.018, 6);
        q.bar(DARK, [s * 0.76, 0.3, -0.24], [s * 0.76, 0.3, 0.24], 0.012, 5);
      }
      q.bar(DARK, [-0.76, 0.3, 0], [0.76, 0.3, 0], 0.012, 5);
      for (const x of [-0.4, 0.4]) {
        q.rbox(WHITE, x, 1.065, -0.12, 0.44, 0.035, 0.065, 0.012);
        if (!LOW) for (let i = 0; i < 4; i++) bx(q, i === 0 ? '#e2445c' : '#2a2e33', x - 0.15 + i * 0.1, 1.1, -0.12, 0.035, 0.002, 0.035);
      }
      const C = ['#22262b', '#f4efe3', '#3d6b9a', '#22262b', '#e2445c'];
      for (let i = 0; i < (LOW ? 3 : 5); i++) {
        const x = -0.62 + i * 0.3,
          r = ((i * 1.7) % 1) - 0.5;
        q.rbox(C[i], x, 1.065, 0.1, 0.075, 0.009, 0.155, 0.004, r);
        bx(q, i % 2 ? '#20262a' : '#7fe0a0', x, 1.0745, 0.1, 0.062, 0.001, 0.135, r);
        if (!LOW)
          q.tube(
            WHITE,
            [
              [x, 1.07, 0.02],
              [x + 0.03, 1.068, -0.05],
              [x - 0.02, 1.075, -0.1],
            ],
            0.003,
            { seg: 3, steps: 5 },
          );
      }
      bx(q, ALU, 0.62, 1.065, 0.02, 0.3, 0.012, 0.21, -0.2);
      q.box('#22262b', 0.6, 1.075, -0.08, 0.3, 0.2, 0.01, -0.2, -0.25, 0);
      bx(q, STEEL, 0, 1.065, -0.26, 0.02, 0.3, 0.02);
    });
    D.stock('barstool', (q) => {
      q.cyl(WOOD, 0, 0.7, 0, 0.17, 0.035, 0.17, 16);
      for (let i = 0; i < 4; i++) {
        const a = (i * PI) / 2 + 0.785;
        q.bar(DARK, [Math.cos(a) * 0.12, 0.7, Math.sin(a) * 0.12], [Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2], 0.012, 5);
      }
      torus(q, DARK, 0, 0.26, 0, 0.165, 0.008, true, 0, 4, 14);
    });
    const cx = 52,
      cz = zS(cx) + 2.9,
      cr = 0.086;
    if (put('charge', cx, cz, cr, { solid: [1.7, 0.6, 1.07], fit: 0 })) {
      const F = frame(cx, cz, cr);
      let p = F(0, -0.25);
      L.twin('w3', p[0], 1.36, p[1], 0.36, 0.36, cr);
      [-0.55, 0.05, 0.6].forEach((lx, i) => {
        p = F(lx, 0.62);
        if (put('barstool', p[0], p[1], i, { solid: [0.34, 0.34, 0.72], fit: 0 }))
          ctx.seat({ at: [p[0], 0, p[1]], h: PI + cr, height: 0.735, kind: 'chair', name: 'Bar stool' });
      });
      D.stock('parasol_o', (q) => parasol(q, '#f5873a', '#f4efe3'));
      p = F(1.25, -0.2);
      put('parasol_o', p[0], p[1], 0.2, { solid: [0.4, 0.4, 2.2], fit: 0 });
    }
    // free chairs, as the sign says
    D.stock('chair_o', (q) => chair(q, '#f5873a'));
    D.stock('chair_g', (q) => chair(q, '#8b9195'));
    {
      const x = 66.5,
        z = zS(x) + 1.3;
      [
        [0, 0, 0.2, 'o'],
        [0.62, 0.1, -0.15, 'g'],
        [1.5, 0.5, 2.4, 'o'],
      ].forEach(([dx, dz, r, c]) => {
        if (put('chair_' + c, x + dx, z + dz, r, { solid: [0.44, 0.46, 0.45], fit: 0 }))
          ctx.seat({ at: [x + dx, 0, z + dz], h: r, height: 0.45, kind: 'chair', name: 'Free chair' });
      });
      put('chair_g', x + 0.62, z + 0.1, -0.1, { y: 0.14, fit: 0 });
      if (put('aframe', x - 1.0, z + 0.5, 0.3, { solid: [0.6, 0.55, 0.9], fit: 0 })) board(L, 'chairs', x - 1.0, z + 0.5, 0.3, true);
    }
    put('hydrant', 24.6, zS(24.6) + 0.7, 0, { solid: [0.3, 0.3, 0.75], fit: 0 });
    put('manhole', 44.5, zS(44.5) + 4.2, 1, { fit: 0, y: K.Y0 });
    put('cover', 63, zS(63) + 2.2, 0.086, { fit: 0, y: K.Y0 });
    put('cone', 58.4, zS(58.4) + 0.9, 0.2, { fit: 0 });
    put('cone', 59.0, zS(59) + 1.1, 1.2, { fit: 0 });
  }
  count('south');
  await D.breath();

  // ================================================================ the lawn south of the spine: orientation games, left as they were at lunch
  {
    const gx = 33,
      gz = 35.6,
      R = 3.1,
      C = ['#e2445c', '#f3c843', '#3fa7d6', '#7fae4a', '#f5873a', '#7a4fb0'];
    {
      const n = 12;
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * PI * 2,
          a1 = ((i + 1) / n) * PI * 2;
        b.sheet(C[i % 6], A(gx, 0, gz), LOW ? 1 : 3, LOW ? 2 : 5, (u, v, o) => {
          const a = a0 + (a1 - a0) * u,
            r = 0.18 + (R - 0.18) * v;
          o.set(
            Math.cos(a) * r,
            0.07 +
              (LOW ? 0.04 * v : 0.05 * Math.sin(a * 3 + v * 5) * v + 0.07 * Math.sin(v * 9 + i) * (1 - v) * v * 4) +
              0.16 * (1 - v) ** 3,
            Math.sin(a) * r,
          );
        });
      }
    }
    D.stock('disc', (q) =>
      q.lathe(
        '#f5873a',
        [
          [0.1, 0],
          [0.06, 0.045],
          [0.025, 0.06],
          [0, 0.06],
        ],
        0,
        0,
        0,
        { seg: 10 },
      ),
    );
    D.stock('disc_b', (q) =>
      q.lathe(
        '#3fa7d6',
        [
          [0.1, 0],
          [0.06, 0.045],
          [0.025, 0.06],
          [0, 0.06],
        ],
        0,
        0,
        0,
        { seg: 10 },
      ),
    );
    for (let i = 0; i < 8; i++) put(i % 2 ? 'disc' : 'disc_b', 40.5 + i * 1.7, 31 + (i % 2 ? 0.5 : -0.5), 0, { fit: 0, y: 0.04 });
    // the tug of war rope, lying where both sides let go
    b.tube(
      '#b59a6a',
      [
        [41, 0.07, 37.6],
        [43, 0.07, 37.2],
        [45.5, 0.07, 37.7],
        [47.5, 0.07, 37.3],
        [50, 0.07, 37.6],
        [52.6, 0.07, 37.1],
        [53.4, 0.07, 37.9],
      ],
      0.022,
      { seg: 5, steps: LOW ? 8 : 40 },
    );
    bx(b, '#e2445c', 47.5, 0.06, 37.3, 0.02, 0.006, 0.34, 0.2);
    for (const x of [45.7, 49.3]) bx(b, WHITE, x, 0.045, 37.5, 0.07, 0.004, 1.4);
    for (let i = 0; i < 5; i++)
      torus(
        b,
        C[i],
        47 + (i % 2 ? 0.45 : -0.45) + (i === 2 ? 0.45 : 0),
        0.07,
        33 + Math.floor((i + 1) / 2) * 0.95,
        0.4,
        0.014,
        true,
        0,
        4,
        LOW ? 10 : 22,
      );
    D.stock('jugs', (q) => {
      q.copy(
        (JT ??= (() => {
          const t = fresh();
          table(t);
          return t;
        })()),
      );
      for (const x of [-0.55, 0.05]) {
        q.cyl('#f4f1e8', x, 0.74, 0, 0.15, 0.1, 0.15, 14);
        q.cyl('#6aa8d8', x, 0.84, 0, 0.14, 0.3, 0.14, 14);
        q.cyl('#6aa8d8', x, 1.14, 0, 0.14, 0.06, 0.05, 14);
        q.cyl('#2f6fb0', x, 1.2, 0, 0.05, 0.03, 0.05, 8);
        bx(q, '#2f6fb0', x, 0.78, 0.15, 0.04, 0.03, 0.05);
      }
      if (!LOW) {
        for (let i = 0; i < 2; i++)
          q.lathe(
            WHITE,
            [
              [0.03, 0],
              [0.04, 0.3 - i * 0.08],
            ],
            0.5 + i * 0.12,
            0.74,
            0.12,
            { seg: 8 },
          );
        bx(q, PLY, 0.55, 0.742, -0.15, 0.23, 0.006, 0.32, 0.2);
        bx(q, WHITE, 0.55, 0.748, -0.15, 0.2, 0.002, 0.28, 0.2);
        q.cyl('#c8392f', 0.3, 0.74, -0.2, 0.012, 0.045, 0.012, 6, 0, 0, 1.3);
      }
    });
    put('jugs', 42.4, 40.7, PI, { solid: [1.8, 0.76, 0.74] });
    D.stock('tent_hq', (q) => tent(q, '#3fa7d6', '#f4efe3'));
    put('tent_hq', 43.3, 40.5, 0, { fit: 0 });
    {
      const x = 55.6,
        zm = 33,
        pts = [];
      for (let k = 0; k <= 10; k++) {
        const a = (k / 10) * PI;
        pts.push([x, 0.2 + Math.sin(a) * 2.75, zm - Math.cos(a) * 2.6]);
      }
      b.tube('#3fa7d6', pts, 0.27, { seg: low ? 6 : 12, steps: low ? 10 : 30 });
      for (const s of [-1, 1]) {
        b.cyl('#f4efe3', x, 0, zm + s * 2.6, 0.31, 0.55, 0.29, 12);
        b.rbox('#e8641f', x + 0.5, 0, zm + s * 2.6, 0.36, 0.3, 0.32, 0.03);
        ctx.disc(x, zm + s * 2.6, 0.34, 0, 2.2);
        if (!low) b.bar('#d8d8d0', [x, 2.0, zm + s * 2.05], [x + 1.6 * s, 0.02, zm + s * 3.6], 0.004, 3);
      }
    }
    D.stock('chart', (q) => {
      for (const s of [-1, 1]) q.bar(WOOD, [s * 0.32, 0, 0.18], [s * 0.26, 1.75, 0], 0.016, 5);
      q.bar(WOOD, [0, 0, -0.5], [0, 1.72, 0], 0.016, 5);
      bx(q, WOOD, 0, 0.8, 0.1, 0.66, 0.03, 0.05);
      q.box(WHITE, 0, 0.83, 0.075, 0.6, 0.85, 0.02, 0, -0.1, 0);
      const T4 = ['#e2445c', '#3fa7d6', '#f3c843', '#7fae4a'];
      T4.forEach((c, i) => {
        bx(q, c, -0.2, 1.5 - i * 0.17, 0.045 + i * 0.017, 0.09, 0.09, 0.004, 0, -0.1);
        if (!LOW)
          for (let k = 0; k < [7, 4, 9, 2][i]; k++)
            bx(q, DARK, -0.08 + k * 0.035, 1.5 - i * 0.17, 0.047 + i * 0.017, 0.008, 0.09, 0.003, 0, -0.1, k % 5 === 4 ? 0.9 : 0);
      });
    });
    put('chart', 44.5, 40.5, PI - 0.3, { solid: [0.7, 0.7, 1.7] });
    if (!low)
      for (let i = 0; i < 4; i++)
        b.rbox('#b59a6a', 40.4 + (i % 2) * 0.12, 0.04 + i * 0.045, 33.2 + (i % 3) * 0.06, 0.62, 0.05, 0.9, 0.02, 0.3 + i * 0.25);
    [
      [25.5, 30.4, '#e2445c'],
      [57, 30.4, '#3fa7d6'],
      [57, 41.2, '#f3c843'],
      [25.5, 41.2, '#7fae4a'],
    ].forEach(([x, z, c], i) => flag(x, z, i * 1.3, c));
    {
      const q = fresh(),
        r = 0.068;
      for (let i = 0; i < 3; i++)
        for (let k = 0; k < 2; k++)
          q.raw(
            new T.TorusGeometry(r - 0.004, 0.011, 4, low ? 10 : 18),
            k ? '#d9b46a' : '#c9a35a',
            A(0, 0, 0, i * 1.047 + k * 0.5, k ? PI / 2 : i * 1.047, k ? i * 1.047 : 0),
          );
      q.ball('#b8924a', 0, 0, 0, r - 0.012, 8);
      const m = q.mesh(D.mat);
      m.name = 'plaza takraw';
      m.castShadow = false;
      K.far(m, 46, 34.6, 0, 22);
      ctx.thing({
        mesh: m,
        at: [46, r, 34.6],
        shape: 'ball',
        mass: 0.18,
        bounce: 0.62,
        kind: 'football',
        name: 'Takraw ball',
        stays: true,
      });
    }
  }
  // ---- a picnic somebody just left, on the lawn beside the Campus Centre
  {
    const x = 17.4,
      z = 31.6,
      r = 0.5,
      F = frame(x, z, r);
    mat(b, x, z, r, '#c8392f', '#f4efe3', low);
    let p = F(0.25, -0.35);
    for (let i = 0; i < (low ? 1 : 3); i++)
      b.box(i === 2 ? '#e9e4d8' : '#c9a36a', p[0], 0.058 + i * 0.042, p[1], 0.33, 0.04, 0.33, r + i * 0.25, 0, 0, 0);
    if (!low) {
      p = F(-0.3, 0.3);
      for (let i = 0; i < 4; i++)
        b.cyl(
          ['#c8392f', '#f4efe3', '#c8392f', '#2f8f83'][i],
          p[0] + (i % 2) * 0.13,
          0.058,
          p[1] + Math.floor(i / 2) * 0.14,
          0.03,
          0.1,
          0.038,
          8,
        );
      p = F(0.5, 0.6);
      b.lathe(
        '#3fa7d6',
        [
          [0.02, 0.02],
          [0.12, 0.012],
          [0.135, 0.03],
          [0.12, 0.034],
          [0, 0.028],
        ],
        p[0],
        0.05,
        p[1],
        { seg: 14 },
      );
      p = F(-0.2, -1.25);
      for (const s2 of [-1, 1]) b.rbox('#f4efe3', p[0] + s2 * 0.07, 0.03, p[1], 0.09, 0.06, 0.25, 0.025, r + 0.4);
      p = F(-0.55, -0.4);
      b.rbox('#3d6b9a', p[0], 0.055, p[1], 0.3, 0.38, 0.2, 0.07, r + 1, -0.3);
    }
    p = F(1.3, 0.2);
    b.rbox('#2f6fb0', p[0], 0.03, p[1], 0.56, 0.3, 0.36, 0.03, r - 0.3);
    b.rbox(WHITE, p[0], 0.33, p[1], 0.58, 0.07, 0.38, 0.02, r - 0.3);
    ctx.rbox(p[0], p[1], 0.58, 0.38, r - 0.3, 0, 0.4);
    ctx.seat({ at: [x, 0, z], h: r + PI / 2, height: 0.08, kind: 'floor', name: 'Picnic mat' });
  }
  count('games');
  await D.breath();

  // ================================================================ the court of building 3: the film on the lawn. By day the screen is up and the mats are out; after dark it plays
  {
    const sx = 52.5,
      sz = -27,
      SW = 8,
      SH = 4,
      y0 = 1.15,
      RS = PI / 2,
      F = frame(sx, sz, RS);
    D.stock('tower', (q) => {
      q.box('#3d4347', 0, 0, 0, 1.1, 0.03, 1.1);
      for (const s of [-1, 1]) bx(q, ALU, s * 0.16, 0.03, 0, 0.045, 5.45, 0.045);
      const n = LOW ? 5 : 13;
      for (let i = 0; i < n; i++) {
        bx(q, ALU, 0, 0.2 + i * (5.2 / (n - 1)) - 0.02, 0, 0.32, 0.03, 0.03);
        if (!LOW && i + 1 < n)
          q.bar(
            ALU,
            [i % 2 ? -0.16 : 0.16, 0.2 + i * (5.2 / (n - 1)), 0],
            [i % 2 ? 0.16 : -0.16, 0.2 + (i + 1) * (5.2 / (n - 1)), 0],
            0.011,
            4,
          );
      }
      for (const s of [-1, 1]) {
        q.bar(STEEL, [0, 2.6, 0], [0, 0.03, s * 0.5], 0.014, 5);
        q.box('#b3b0a8', s * 0.36, 0.03, 0, 0.3, 0.22, 0.6, 0, 0, 0, 0.02);
      }
    });
    const t0 = F(-SW / 2 - 0.25, 0),
      t1 = F(SW / 2 + 0.25, 0);
    put('tower', t0[0], t0[1], RS, { solid: [0.6, 1.0, 3], fit: 0 });
    put('tower', t1[0], t1[1], RS, { solid: [0.6, 1.0, 3], fit: 0 });
    for (const y of [y0 - 0.12, y0 + SH + 0.09]) {
      b.box(ALU, sx, y, sz, 0.045, 0.045, SW + 0.5, 0, 0, 0, 0);
      if (!low) b.box(ALU, sx, y + (y > 2 ? 0.2 : -0.2), sz, 0.045, 0.045, SW + 0.5, 0, 0, 0, 0);
    }
    if (!low)
      for (let i = 0; i <= 16; i++) {
        const z = sz - SW / 2 + (i * SW) / 16;
        b.bar('#d8d8d0', [sx, y0 + SH + 0.1, z], [sx + 0.01, y0 + SH, z], 0.004, 3);
        b.bar('#d8d8d0', [sx, y0 - 0.1, z], [sx + 0.01, y0, z], 0.004, 3);
      }
    L.panel('film', sx + 0.02, y0, sz, SW, SH, RS, {
      nx: low ? 4 : 10,
      ny: low ? 2 : 5,
      mode: 1,
      amp: 0.035,
      hold: (u, v) => Math.sin(PI * u) * Math.sin(PI * v),
      glow: 0.95,
      one: true,
    });
    L.panel('white', sx + 0.016, y0, sz, SW, SH, RS + PI, {
      nx: low ? 4 : 10,
      ny: low ? 2 : 5,
      mode: 1,
      amp: -0.035,
      hold: (u, v) => Math.sin(PI * u) * Math.sin(PI * v),
      color: '#b9bcc0',
      one: true,
    });
    D.stock('pa', (q) => {
      for (let i = 0; i < 3; i++) q.bar(DARK, [0, 0.8, 0], [Math.sin(i * 2.094) * 0.5, 0.01, Math.cos(i * 2.094) * 0.5], 0.014, 5);
      q.bar(DARK, [0, 0.7, 0], [0, 1.5, 0], 0.018, 6);
      q.rbox('#1f2124', 0, 1.5, 0, 0.38, 0.62, 0.34, 0.03);
      bx(q, '#3d4043', 0, 1.54, 0.171, 0.32, 0.54, 0.004);
      if (!LOW) {
        q.cyl('#15171a', 0, 1.7, 0.176, 0.12, 0.006, 0.12, 16, 0, PI / 2);
        bx(q, '#15171a', 0, 1.94, 0.176, 0.22, 0.09, 0.004);
      }
    });
    for (const s of [-1, 1]) {
      const p = F(s * (SW / 2 + 1.3), 0.6);
      put('pa', p[0], p[1], RS + s * -0.3, { solid: [0.5, 0.5, 2.1] });
    }
    D.stock('proj', (q) => {
      for (const y of [0.1, 0.56]) {
        q.box('#1d1f22', 0, y, 0, 0.8, 0.44, 0.56, 0, 0, 0, 0.012);
        for (const s of [-1, 1]) {
          bx(q, ALU, s * 0.39, y, 0, 0.03, 0.44, 0.58);
          bx(q, ALU, 0, y + (s > 0 ? 0.425 : 0), 0, 0.82, 0.016, 0.58);
        }
        if (!LOW) for (const s of [-1, 1]) bx(q, ALU, s * 0.2, y + 0.2, 0.285, 0.1, 0.06, 0.012);
      }
      for (const [sx2, sz2] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ])
        q.cyl('#1c1e20', sx2 * 0.32, 0, sz2 * 0.2, 0.05, 0.035, 0.05, 8, 0, 0, PI / 2);
      q.rbox('#e6e6e2', 0, 1.01, 0, 0.46, 0.15, 0.36, 0.03);
      q.cyl('#1c1e20', 0.1, 1.085, 0.2, 0.055, 0.08, 0.05, 12, 0, PI / 2);
      q.cyl('#58b4e6', 0.1, 1.085, 0.243, 0.04, 0.004, 0.04, 10, 0, PI / 2);
      if (!LOW) {
        bx(q, '#1c1e20', -0.12, 1.16, 0, 0.14, 0.004, 0.2);
        bx(q, ALU, 0.3, 1.01, -0.05, 0.24, 0.012, 0.17, 0.3);
        q.box('#22262b', 0.3, 1.02, -0.13, 0.24, 0.16, 0.008, 0.3, -0.2, 0);
      }
    });
    let p = F(0, 10.2);
    put('proj', p[0], p[1], RS + PI, { solid: [0.84, 0.6, 1.16] });
    const pj = p;
    D.stock('reel', (q) => {
      for (const s of [-1, 1]) {
        q.cyl('#e8641f', s * 0.14, 0.06, 0, 0.21, 0.02, 0.21, 16, 0, 0, PI / 2);
        q.bar(DARK, [s * 0.17, 0.27, 0], [s * 0.17, 0, 0.2], 0.012, 4);
        q.bar(DARK, [s * 0.17, 0.27, 0], [s * 0.17, 0, -0.2], 0.012, 4);
      }
      q.cyl('#22262b', 0, 0.115, 0, 0.14, 0.26, 0.14, 12, 0, 0, PI / 2);
      q.bar(DARK, [-0.17, 0.45, 0], [0.17, 0.45, 0], 0.012, 5);
      for (const s of [-1, 1]) q.bar(DARK, [s * 0.17, 0.27, 0], [s * 0.17, 0.45, 0], 0.012, 4);
    });
    p = F(1.4, 10.6);
    put('reel', p[0], p[1], 0.5, { solid: [0.4, 0.45, 0.47] });
    if (!low) {
      const e = F(SW / 2 + 1.3, 0.9);
      b.tube(
        '#e8641f',
        [
          [p[0], 0.05, p[1] - 0.2],
          [p[0] - 1.5, 0.05, p[1] - 1.2],
          [(p[0] + e[0]) / 2 + 0.6, 0.05, (p[1] + e[1]) / 2 - 0.5],
          [e[0] + 0.8, 0.05, e[1] + 0.3],
          [e[0], 0.05, e[1]],
        ],
        0.012,
        { seg: 4, steps: 18 },
      );
    }
    // mats, bean bags and what people brought
    const MC = [
      ['#c8392f', '#f4efe3'],
      ['#2f6fb0', '#f3c843'],
      ['#3f8f5a', '#f4efe3'],
      ['#f5873a', '#7a1f45'],
      ['#7a4fb0', '#f4efe3'],
      ['#e0b424', '#2f6fb0'],
      ['#22423a', '#f0a8b8'],
    ];
    const mats = [
      [3.2, -2.6, 0.1],
      [3.4, 0.4, -0.15],
      [3.1, 3.1, 0.2],
      [6.0, -1.4, -0.1],
      [6.3, 1.9, 0.12],
      [8.6, -3.0, 0.3],
      [8.8, 3.6, -0.25],
    ];
    mats.slice(0, low ? 5 : 7).forEach(([lz, lx, r], i) => {
      const q = F(lx, lz);
      mat(b, q[0], q[1], RS + r, MC[i][0], MC[i][1], low);
    });
    const BB = [
      [2.6, -1.2, '#e2445c'],
      [2.9, 1.6, '#3fa7d6'],
      [5.4, 0.3, '#f3c843'],
      [5.8, -3.2, '#7fae4a'],
      [8.0, 1.2, '#f5873a'],
    ];
    BB.forEach(([lz, lx, c], i) => {
      const q = F(lx, lz);
      b.ball(c, q[0], 0.27, q[1], [0.5, 0.27, 0.46], low ? 8 : 16, i);
      b.ball(c, q[0] - 0.12, 0.44, q[1], [0.3, 0.2, 0.36], low ? 6 : 12, i);
      ctx.disc(q[0], q[1], 0.42, 0, 0.3);
      ctx.seat({ at: [q[0], 0, q[1]], h: RS + PI, height: 0.4, kind: 'sofa', name: 'Bean bag' });
    });
    if (!low) {
      p = F(-0.6, 3.2);
      b.rbox('#2f6fb0', p[0], 0.05, p[1], 0.56, 0.3, 0.36, 0.03, 0.4);
      b.rbox(WHITE, p[0], 0.35, p[1], 0.58, 0.07, 0.38, 0.02, 0.4);
      p = F(0.9, 6.3);
      for (let i = 0; i < 3; i++) b.box(i ? '#e9e4d8' : '#c8392f', p[0], 0.06 + i * 0.045, p[1], 0.34, 0.045, 0.34, 0.2 + i * 0.3);
      p = F(2.2, 6.1);
      for (let i = 0; i < 4; i++) {
        b.cyl(
          ['#c8392f', '#f4efe3', '#2f8f83', '#f3c843'][i],
          p[0] + (i % 2) * 0.12,
          0.057,
          p[1] + Math.floor(i / 2) * 0.13,
          0.032,
          0.11,
          0.04,
          8,
        );
      }
      p = F(-3.0, 8.5);
      for (const s of [-1, 1]) b.rbox('#f4efe3', p[0] + s * 0.07, 0.057, p[1], 0.09, 0.06, 0.25, 0.025, 0.6);
    }
    // lanterns on the mats and a line of bulbs from the screen to two poles behind the last row
    for (const [lz, lx] of [
      [3.2, -3.4],
      [3.3, 1.2],
      [6.1, -0.6],
      [8.7, 2.8],
    ]) {
      const q = F(lx, lz);
      b.cyl('#3a3f44', q[0], 0.057, q[1], 0.06, 0.02, 0.06, 8);
      L.round(
        '#ffd98a',
        q[0],
        0.077,
        q[1],
        [
          [0.05, 0],
          [0.075, 0.07],
          [0.06, 0.15],
          [0.02, 0.17],
        ],
        low ? 5 : 8,
        { glow: 1.5 },
      );
    }
    const pa = F(-SW / 2 - 0.6, 13),
      pb = F(SW / 2 + 0.6, 13);
    put('pole', pa[0], pa[1], 0, { solid: [0.3, 0.3, 2.2] });
    put('pole', pb[0], pb[1], 0, { solid: [0.3, 0.3, 2.2] });
    L.festoon([t0[0], 5.4, t0[1]], [pa[0], 4.22, pa[1]], 0.9, 0.5);
    L.festoon([t1[0], 5.4, t1[1]], [pb[0], 4.22, pb[1]], 0.9, 0.5);
    L.festoon([pa[0], 4.22, pa[1]], [pb[0], 4.22, pb[1]], 0.6, 0.5);
    p = F(-SW / 2 - 2.2, 12.4);
    flag(p[0], p[1], 0.4, '#5a3d86');
    p = F(SW / 2 + 2.2, 12.4);
    flag(p[0], p[1], 2.4, '#e2445c');
    ctx.spot({
      id: 'plaza-film',
      at: [pj[0] + 1.6, 0, pj[1] + 1.2],
      r: 2.4,
      text: 'Watch the film on the lawn',
      when: (h) => (h >= 19.5 || h < 1 ? true : 'It starts when it is dark enough. That is the whole schedule.'),
      min: 40,
      fx: { sanity: 9, energy: 3 },
      say: [
        'The last submission. Everybody on the lawn has lived this film.',
        'Somebody cries at the part with the printer. You understand.',
        'The projector fan is louder than the dialogue. Nobody minds.',
      ],
    });
    void pb;
  }
  // ---- kites over the far end of the court: somebody tied them down and went for lunch
  {
    const sx = 73,
      sz = -43;
    D.stock('chair_o2', (q) => chair(q, '#2f8f83'));
    if (put('chair_o2', sx - 0.9, sz + 0.4, 1.9, { solid: [0.44, 0.46, 0.45] }))
      ctx.seat({ at: [sx - 0.9, 0, sz + 0.4], h: 1.9, height: 0.45, kind: 'chair', name: 'Camp chair' });
    [
      [6, 11.5, -5, '#e2445c', '#f3c843', 0.4],
      [9.5, 15, 1.5, '#2f8fb0', '#f4efe3', 2.3],
      [3.5, 8.5, 4, '#7fae4a', '#f5873a', 4.1],
    ]
      .slice(0, low ? 2 : 3)
      .forEach(([dx, y, dz, c1, c2, ph], i) => {
        const px = sx + i * 0.5 - 0.5,
          pz = sz + (i % 2) * 0.4;
        b.bar(WOOD, [px, 0, pz], [px - 0.05, 0.34, pz], 0.012, 4);
        if (!low) torus(b, '#f4efe3', px - 0.03, 0.2, pz, 0.03, 0.008, true, 0, 4, 8);
        kite(L, px - 0.04, 0.3, pz, px + dx, y, pz + dz, c1, c2, ph);
      });
    if (!low) {
      b.rbox('#f5873a', sx + 0.2, 0.03, sz + 1.0, 0.7, 0.16, 0.26, 0.06, 0.6);
      b.cyl('#3fa7d6', sx - 0.6, 0.03, sz - 0.3, 0.035, 0.2, 0.035, 8);
    }
  }
  count('film');
}
let JT = null;
/** Stacking chair. Seat at 0.45. */
function chair(q, col) {
  q.rbox(col, 0, 0.43, 0, 0.42, 0.03, 0.42, 0.012);
  q.rbox(col, 0, 0.62, -0.215, 0.42, 0.3, 0.03, 0.012, 0, -0.14);
  for (const [sx, sz] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ])
    q.bar(STEEL, [sx * 0.18, 0.43, sz * 0.18], [sx * 0.2, 0, sz * 0.21], 0.011, 5);
  for (const s of [-1, 1]) q.bar(STEEL, [s * 0.18, 0.44, -0.19], [s * 0.18, 0.66, -0.225], 0.011, 5);
}
/** Picnic mat with stripes and one corner folded over. */
function mat(b, x, z, ry, c1, c2, low) {
  b.box(c1, x, 0.045, z, 1.5, 0.012, 2.0, ry, 0, 0, 0);
  if (low) return;
  const c = Math.cos(ry),
    s = Math.sin(ry);
  for (const k of [-0.5, 0, 0.5]) bx(b, c2, x + c * k, 0.057, z - s * k, 0.12, 0.002, 2.0, ry);
  b.box(c1, x + c * 0.68 + s * 0.9, 0.06, z - s * 0.68 + c * 0.9, 0.3, 0.012, 0.3, ry + 0.785, 0.5, 0, 0);
}
/** A kite on a line from a peg, in the live mesh: it drifts. */
function kite(L, sx, sy, sz, x, y, z, c1, c2, ph) {
  const a = Math.atan2(x - sx, z - sz),
    u = [Math.cos(a), 0, -Math.sin(a)],
    t = 0.75,
    v = [Math.sin(a) * Math.sin(t), Math.cos(t), Math.cos(a) * Math.sin(t)],
    P = (i, j) => [x + u[0] * i + v[0] * j, y + v[1] * j, z + u[2] * i + v[2] * j],
    k = [6, 1.1, ph],
    T2 = P(0, 0.6),
    B = P(0, -0.8),
    Lf = P(-0.5, 0.12),
    Rt = P(0.5, 0.12),
    M = P(0, 0.12);
  L.tris(c1, [T2, Lf, M, B, M, Lf], k, [x, y, z]);
  L.tris(c2, [T2, M, Rt, B, Rt, M], k, [x, y, z]);
  L.tris('#e8e4d8', [[sx, sy, sz], [sx + u[0] * 0.02, sy, sz + u[2] * 0.02], M], [6, (p) => (p[1] > sy + 1 ? 1.1 : 0), ph], [x, y, z]);
  for (let i = 1; i <= 3; i++) {
    const q = P(0.12 * Math.sin(i * 2), -0.8 - i * 0.5);
    L.tris(
      i % 2 ? c2 : c1,
      [q, [q[0] + u[0] * 0.14, q[1] + 0.1, q[2] + u[2] * 0.14], [q[0] - u[0] * 0.14, q[1] + 0.1, q[2] - u[2] * 0.14]],
      [6, 1.1 + i * 0.12, ph + i * 0.5],
      [x, y, z],
    );
    L.tris('#e8e4d8', [B, [B[0] + 0.01, B[1], B[2]], q], [6, (p) => (p === q ? 1.1 + i * 0.12 : 1.1), ph], [x, y, z]);
  }
}
