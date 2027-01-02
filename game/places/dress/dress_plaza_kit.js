// Furniture of the plaza, each drawn once at 0, 0, 0 looking along +z: tents, tables, stools, crates, stands, bins, covers.
import * as T from '../../engine/three.module.min.js';
import { Build, LOW } from '../../engine/kit.js';
export const PI = Math.PI,
  A = Build.at,
  ALU = '#b4babf',
  STEEL = '#7d858b',
  DARK = '#2b2f33',
  WOOD = '#b98d5a',
  PLY = '#d6b98c',
  WHITE = '#eceae4',
  CARD = '#b7905f';
let seed = 20261;
export const rnd = (a = 1, b) => {
    seed = (seed * 16807) % 2147483647;
    const r = (seed - 1) / 2147483646;
    return b === undefined ? r * a : a + r * (b - a);
  },
  pick = (l) => l[Math.floor(rnd() * l.length)];
/** Round things of this builder get exactly the number of sides asked for (fewer on phones): the kit would give a coin 18 sides. */
export function exact(q) {
  if (q.exact) return q;
  q.exact = true;
  const n = (s) => (s < 0 || s < 5 ? s : -(LOW ? Math.max(4, Math.round(s * 0.55)) : s)),
    P = Build.prototype;
  q.cyl = function (c, x, y, z, r, h, r2 = r, s = 12, ...a) {
    return P.cyl.call(this, c, x, y, z, r, h, r2, n(s), ...a);
  };
  q.bar = function (c, a, b, r, s = 6, r2 = r) {
    return P.bar.call(this, c, a, b, r, n(s), r2);
  };
  q.ball = function (c, x, y, z, r, s = 12, ...a) {
    return P.ball.call(this, c, x, y, z, r, n(s), ...a);
  };
  q.lathe = function (c, o, x, y, z, k = {}) {
    return P.lathe.call(this, c, o, x, y, z, { ...k, seg: n(k.seg ?? 14) });
  };
  q.tube = function (c, p, r, k = {}) {
    return P.tube.call(this, c, p, r, { ...k, seg: n(k.seg ?? 6) });
  };
  return q;
}
/** A new builder of that kind. */
export const fresh = () => exact(new Build());
/** Ring, lying flat (or standing, looking along z). */
export const torus = (q, col, x, y, z, R, r, flat = true, ry = 0, a = 6, n = 18) =>
  q.raw(new T.TorusGeometry(R, r, LOW ? 4 : a, LOW ? Math.max(8, n >> 1) : n), col, A(x, y, z, ry, flat ? PI / 2 : 0));
/** Box without the rounded rim: for the many small parts. */
export const bx = (q, c, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0) => q.box(c, x, y, z, w, h, d, ry, rx, rz, 0);
/** Where a point of something set down at x, z and turned by ry is in the world. */
export const frame = (x, z, ry = 0) => {
  const c = Math.cos(ry),
    s = Math.sin(ry);
  return (lx = 0, lz = 0) => [x + c * lx + s * lz, z - s * lx + c * lz];
};

/** Pop-up tent, 3 by 3 metres, open on all sides. */
export function tent(q, col, val = col) {
  const H = 2.08,
    R = 1.5,
    P = 3.0,
    E = H + 0.12;
  for (const [sx, sz] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ]) {
    const x = sx * (R - 0.03),
      z = sz * (R - 0.03);
    bx(q, ALU, x, 0.012, z, 0.044, H, 0.044);
    bx(q, STEEL, x, 0, z, 0.13, 0.012, 0.13);
    if (!LOW) {
      bx(q, DARK, x, 1.02, z, 0.058, 0.1, 0.058);
      q.bar(ALU, [x, H + 0.03, z], [0, P - 0.05, 0], 0.011, 4);
    }
    if (sz < 0) {
      q.cyl('#33383c', x, 0.012, z, 0.17, 0.07, 0.17, 10);
      if (!LOW) q.cyl('#3d4347', x, 0.086, z, 0.16, 0.07, 0.16, 10);
    }
  }
  for (const [x, z, w, d] of [
    [0, 1, 2 * R, 0.03],
    [0, -1, 2 * R, 0.03],
    [1, 0, 0.03, 2 * R],
    [-1, 0, 0.03, 2 * R],
  ]) {
    bx(q, ALU, x * (R - 0.03), H, z * (R - 0.03), w, 0.03, d);
    bx(q, val, x * (R + 0.004), H - 0.16, z * (R + 0.004), w > 1 ? w + 0.02 : 0.012, 0.3, d > 1 ? d + 0.02 : 0.012);
  }
  const C = [
    [-R, -R],
    [R, -R],
    [R, R],
    [-R, R],
  ];
  for (let k = 0; k < 4; k++) {
    const [ax, az] = C[k],
      [cx, cz] = C[(k + 1) % 4];
    q.sheet(
      col,
      A(0, 0, 0),
      LOW ? 1 : 6,
      LOW ? 1 : 4,
      (u, v, o) => {
        const s = LOW ? 0 : 0.06 * Math.sin(PI * u) * Math.sin(PI * v);
        o.set((ax + (cx - ax) * u) * (1 - v) * 1.012, E + (P - E) * v - s, (az + (cz - az) * u) * (1 - v) * 1.012);
      },
      { both: true },
    );
  }
  if (!LOW) {
    for (const [ax, az, cx, cz] of [
      [-R, R, R, R],
      [-R, -R, R, -R],
      [R, -R, R, R],
      [-R, -R, -R, R],
    ]) {
      const k = 0.975,
        a = [ax * k, az * k],
        c = [cx * k, cz * k],
        m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
      for (const [p, y0, r, y1] of [
        [a, H, m, H - 0.42],
        [a, H - 0.42, m, H],
        [m, H, c, H - 0.42],
        [m, H - 0.42, c, H],
      ])
        q.bar(STEEL, [p[0], y0, p[1]], [r[0], y1, r[1]], 0.007, 4);
    }
    bx(q, ALU, 0, P - 0.62, 0, 0.03, 0.6, 0.03);
  }
}
/** Folding table. Top at 0.74. */
export function table(q, w = 1.8, d = 0.76, top = '#e9e7e1') {
  q.box(top, 0, 0.705, 0, w, 0.035, d);
  bx(q, STEEL, 0, 0.675, 0, w - 0.3, 0.03, 0.03);
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - 0.2),
      z = d / 2 - 0.09;
    q.bar(DARK, [x, 0.7, -z], [x, 0.02, -z], 0.013, 5);
    q.bar(DARK, [x, 0.7, z], [x, 0.02, z], 0.013, 5);
    q.bar(DARK, [x, 0.03, -z], [x, 0.03, z], 0.013, 5);
    if (!LOW) q.bar(STEEL, [x, 0.45, 0], [x - s * 0.3, 0.68, 0], 0.008, 4);
  }
}
/** Cloth over a table, hanging in folds. sides: f(ront) b(ack) l r */
export function skirt(q, col, w = 1.84, d = 0.8, h = 0.742, drop = 0.66, sides = 'fblr') {
  bx(q, col, 0, h, 0, w, 0.006, d);
  const f = (x0, z0, x1, z1, nx, nz, len) =>
    q.sheet(
      col,
      A(0, 0, 0),
      LOW ? 1 : Math.round(len * 12),
      LOW ? 1 : 2,
      (u, v, o) => {
        const g = LOW ? 0 : (Math.sin(u * len * 17) * 0.5 + 0.5) * 0.035 * v;
        o.set(x0 + (x1 - x0) * u + nx * g, h + 0.006 - drop * v, z0 + (z1 - z0) * u + nz * g);
      },
      { both: true },
    );
  if (sides.includes('f')) f(-w / 2, d / 2, w / 2, d / 2, 0, 1, w);
  if (sides.includes('b')) f(w / 2, -d / 2, -w / 2, -d / 2, 0, -1, w);
  if (sides.includes('l')) f(-w / 2, -d / 2, -w / 2, d / 2, -1, 0, d);
  if (sides.includes('r')) f(w / 2, d / 2, w / 2, -d / 2, 1, 0, d);
}
/** The red plastic stool of every coffee shop. Seat at 0.455. */
export function stool(q, col = '#c8392f') {
  q.rbox(col, 0, 0.425, 0, 0.31, 0.03, 0.31, 0.011);
  for (const [sx, sz] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ])
    q.bar(col, [sx * 0.165, 0, sz * 0.165], [sx * 0.125, 0.43, sz * 0.125], 0.021, 4, 0.025);
  if (!LOW) {
    for (const s of [-1, 1]) {
      bx(q, col, 0, 0.19, s * 0.152, 0.3, 0.03, 0.012);
      bx(q, col, s * 0.152, 0.19, 0, 0.012, 0.03, 0.3);
    }
    q.cyl('#8f241d', 0, 0.4551, 0, 0.04, 0.002, 0.04, 10);
  }
}
/** Milk crate. */
export function crate(q, col = '#2f6fb0', w = 0.36, h = 0.27, d = 0.36) {
  bx(q, col, 0, 0, 0, w, 0.015, d);
  for (const [sx, sz] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ])
    bx(q, col, sx * (w / 2 - 0.012), 0, sz * (d / 2 - 0.012), 0.024, h, 0.024);
  for (const y of LOW ? [h - 0.06] : [0.05, 0.13, h - 0.045])
    for (const s of [-1, 1]) {
      bx(q, col, 0, y, s * (d / 2 - 0.006), w, LOW ? 0.06 : 0.035, 0.012);
      bx(q, col, s * (w / 2 - 0.006), y, 0, 0.012, LOW ? 0.06 : 0.035, d);
    }
}
/** Cardboard box with tape. */
export function carton(q, x, y, z, w, h, d, ry = 0, col = CARD) {
  q.box(col, x, y, z, w, h, d, ry);
  if (!LOW) {
    bx(q, '#d9c7a0', x, y + h, z, w * 1.002, 0.002, 0.05, ry);
    bx(q, '#8f6d43', x, y + h * 0.35, z, w * 1.004, 0.004, d * 1.004, ry);
  }
  return q;
}
/** Standing board that folds: two faces w by h. The face looks along +z and -z. */
export function aframe(q, col = '#f2efe6', w = 0.6, h = 0.95, t = 0.27) {
  for (const s of [-1, 1]) q.box(col, 0, 0.012, s * 0.135, w, h, 0.022, 0, -s * t, 0);
  if (!LOW) {
    bx(q, STEEL, 0, h * 0.96, 0, w * 0.5, 0.02, 0.05);
    for (const x of [-1, 1]) q.bar(DARK, [x * (w / 2 - 0.03), 0.4, 0.14], [x * (w / 2 - 0.03), 0.4, -0.14], 0.005, 4);
  }
}
/** Base and pole of a roll-up banner; the print is in the live mesh. */
export function rollup(q) {
  q.box(ALU, 0, 0.012, 0, 0.92, 0.07, 0.1);
  for (const s of [-1, 1]) bx(q, DARK, s * 0.36, 0, 0, 0.05, 0.012, 0.36);
  bx(q, DARK, 0, 0.08, -0.035, 0.018, 1.98, 0.018);
  bx(q, ALU, 0, 2.04, -0.01, 0.88, 0.028, 0.03);
}
/** Pole in a heavy foot, for bunting and lights. */
export function pole(q, h = 4.2, col = '#e6e1d4') {
  q.cyl('#3a3f44', 0, 0, 0, 0.24, 0.09, 0.22, 14);
  q.cyl(DARK, 0, 0.09, 0, 0.05, 0.14, 0.04, 8);
  q.cyl(col, 0, 0.1, 0, 0.026, h - 0.1, 0.02, 8);
  if (!LOW) {
    q.ball('#d9a441', 0, h + 0.02, 0, 0.035, 8);
    q.cyl('#f0c419', 0, 0.3, 0, 0.029, 0.5, 0.028, 8);
  }
}
/** Concrete block with a tall mast, for the big banner. */
export function mast(q, h = 5.4) {
  q.box('#b3b0a8', 0, 0, 0, 0.62, 0.5, 0.62, 0, 0, 0, 0.03);
  if (!LOW) {
    for (let i = 0; i < 4; i++)
      for (const s of [-1, 1]) {
        bx(q, i % 2 ? '#1f2224' : '#f0c419', -0.232 + i * 0.155, 0.04, s * 0.3115, 0.155, 0.16, 0.002);
        bx(q, i % 2 ? '#1f2224' : '#f0c419', s * 0.3115, 0.04, -0.232 + i * 0.155, 0.002, 0.16, 0.155);
      }
  }
  q.cyl('#5b6166', 0, 0.5, 0, 0.07, 0.25, 0.06, 10);
  q.cyl('#d7dadc', 0, 0.5, 0, 0.045, h - 0.5, 0.04, 10);
  q.ball('#c8392f', 0, h + 0.03, 0, 0.06, 8);
}
/** White plinth for a model. Top at 1.0. */
export function plinth(q) {
  bx(q, '#3a3d40', 0, 0, 0, 0.46, 0.04, 0.46);
  q.box('#f3f1ea', 0, 0.04, 0, 0.5, 0.96, 0.5, 0, 0, 0, 0.006);
}
/** Wheelie bin. */
export function wheelie(q, col = '#2f7a4a', lid = col) {
  q.rbox(col, 0, 0.1, 0, 0.5, 0.82, 0.56, 0.04);
  q.rbox(lid, 0, 0.92, 0.01, 0.54, 0.06, 0.62, 0.02);
  for (const s of [-1, 1]) q.cyl('#1d1f21', s * 0.25, 0.078, -0.24, 0.1, 0.045, 0.1, 12, 0, 0, PI / 2);
  if (!LOW) {
    q.bar('#1d1f21', [-0.22, 0.95, -0.33], [0.22, 0.95, -0.33], 0.014, 6);
    bx(q, '#f3f1ea', 0, 0.5, 0.282, 0.2, 0.2, 0.003);
    bx(q, col, 0, 0.56, 0.284, 0.05, 0.08, 0.003);
  }
}
/** Three recycling bins in a row. */
export function recycle(q) {
  [
    ['#2f6fb0', -0.48],
    ['#e0b424', 0],
    ['#3f8f5a', 0.48],
  ].forEach(([c, x]) => {
    q.rbox('#9aa1a6', x, 0.03, 0, 0.42, 0.72, 0.42, 0.03);
    q.rbox(c, x, 0.75, 0, 0.44, 0.22, 0.44, 0.04);
    bx(q, DARK, x, 0, 0, 0.36, 0.03, 0.36);
    q.cyl('#17191a', x, 0.853, 0.2215, 0.085, 0.004, 0.085, 14, 0, PI / 2);
    if (!LOW) bx(q, WHITE, x, 0.42, 0.2115, 0.2, 0.2, 0.002);
  });
}
/** Manhole cover in its frame. */
export function manhole(q, r = 0.36) {
  q.cyl('#4b4e50', 0, 0, 0, r, 0.009, r, 22);
  q.cyl('#63676a', 0, 0.006, 0, r - 0.05, 0.007, r - 0.05, 22);
  if (!LOW) {
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++) if (Math.hypot(i, j) < 2.6) bx(q, '#565a5c', i * 0.105, 0.012, j * 0.105, 0.07, 0.004, 0.07);
    for (const s of [-1, 1]) bx(q, '#1c1e1f', s * (r - 0.09), 0.012, 0, 0.03, 0.0045, 0.06);
  }
}
/** Square service cover with a lifting key hole. */
export function cover(q, w = 0.6, d = 0.6) {
  bx(q, '#55595b', 0, 0, 0, w, 0.008, d);
  bx(q, '#6d7174', 0, 0.004, 0, w - 0.06, 0.007, d - 0.06);
  if (!LOW) {
    for (let i = 0; i < 5; i++) bx(q, '#5c6062', 0, 0.011, -d / 2 + 0.09 + (i * (d - 0.18)) / 4, w - 0.14, 0.003, 0.02);
    bx(q, '#1c1e1f', w / 2 - 0.08, 0.011, 0, 0.03, 0.004, 0.05);
    bx(q, '#1c1e1f', -w / 2 + 0.08, 0.011, 0, 0.03, 0.004, 0.05);
  }
}
/** Slot drain: a strip of grating l long across the paving. */
export function drain(q, l = 9, w = 0.18) {
  bx(q, '#4c4f51', 0, 0, 0, w + 0.05, 0.006, l);
  bx(q, '#222425', 0, 0.002, 0, w, 0.006, l - 0.04);
  const n = LOW ? 0 : Math.round(l / 0.12);
  for (let i = 0; i < n; i++) bx(q, '#7b8084', 0, 0.006, -l / 2 + 0.06 + (i * (l - 0.12)) / (n - 1), w, 0.005, 0.045);
}
/** Pillar hydrant. */
export function hydrant(q) {
  q.lathe(
    '#c8322b',
    [
      [0.14, 0],
      [0.14, 0.035],
      [0.085, 0.06],
      [0.08, 0.56],
      [0.1, 0.58],
      [0.1, 0.64],
      [0.07, 0.7],
      [0.035, 0.74],
      [0, 0.745],
    ],
    0,
    0,
    0,
    { seg: 14 },
  );
  for (const s of [-1, 1]) {
    q.cyl('#c8322b', s * 0.12, 0.44, 0, 0.045, 0.1, 0.045, 10, 0, 0, PI / 2);
    q.cyl('#e0b424', s * 0.18, 0.44, 0, 0.052, 0.035, 0.052, 8, 0, 0, PI / 2);
  }
  q.cyl('#e0b424', 0, 0.745, 0, 0.03, 0.03, 0.03, 5);
  if (!LOW)
    for (let i = 0; i < 6; i++) q.cyl('#8f241d', Math.cos(i * 1.047) * 0.115, 0.035, Math.sin(i * 1.047) * 0.115, 0.012, 0.012, 0.012, 6);
}
/** Electrical cabinet on a plinth, back to a wall. */
export function cabinet(q, col = '#8a9a8d') {
  q.box('#a9a69e', 0, 0, 0, 1.0, 0.1, 0.46);
  q.rbox(col, 0, 0.1, 0, 0.92, 1.25, 0.4, 0.015);
  bx(q, '#6f7d72', 0, 1.35, 0, 0.98, 0.03, 0.46);
  if (!LOW) {
    bx(q, '#57635a', 0, 0.14, 0.201, 0.006, 1.16, 0.004);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) bx(q, '#6f7d72', s * 0.23, 0.95 + i * 0.045, 0.202, 0.3, 0.012, 0.01, 0, 0.5);
      bx(q, '#c9cdd0', s * 0.05, 0.7, 0.205, 0.02, 0.12, 0.014);
    }
    q.prism(
      '#f0c419',
      [
        [0, 0.09],
        [0.075, -0.05],
        [-0.075, -0.05],
      ],
      0.23,
      0.5,
      0.204,
      0.003,
      { rx: -PI / 2 },
    );
    bx(q, '#1f2224', 0.23, 0.46, 0.206, 0.012, 0.07, 0.002);
  }
}
/** Traffic cone. */
export function cone(q, col = '#e8641f') {
  bx(q, col, 0, 0, 0, 0.3, 0.028, 0.3);
  q.lathe(
    col,
    [
      [0.115, 0.028],
      [0.034, 0.47],
      [0.028, 0.48],
      [0, 0.48],
    ],
    0,
    0,
    0,
    { seg: 12 },
  );
  q.lathe(
    WHITE,
    [
      [0.089, 0.2],
      [0.066, 0.33],
    ],
    0,
    0,
    0,
    { seg: 12 },
  );
}
/** Yellow floor sign. */
export function wet(q) {
  for (const s of [-1, 1]) q.box('#f2c81e', 0, 0.01, s * 0.1, 0.3, 0.64, 0.012, 0, -s * 0.3, 0);
  bx(q, '#caa516', 0, 0.615, 0, 0.16, 0.03, 0.05);
}
/** Big sun umbrella on a foot. gores alternate col and col2. */
export function parasol(q, col = '#f4efe3', col2 = col, r = 1.35) {
  q.cyl('#3a3f44', 0, 0, 0, 0.26, 0.07, 0.24, 14);
  q.cyl(WOOD, 0, 0.07, 0, 0.024, 2.5, 0.022, 8);
  const n = 8;
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * PI * 2,
      a1 = ((i + 1) / n) * PI * 2;
    q.sheet(
      i % 2 ? col2 : col,
      A(0, 0, 0),
      LOW ? 1 : 3,
      LOW ? 1 : 3,
      (u, v, o) => {
        const a = a0 + (a1 - a0) * u,
          k = r * (1 - v) * (1 - (LOW ? 0 : 0.05 * Math.sin(PI * u) * (1 - v)));
        o.set(Math.cos(a) * k, 2.16 + 0.42 * v - (LOW ? 0 : 0.05 * Math.sin(PI * u) * Math.sin(PI * v)), Math.sin(a) * k);
      },
      { both: true, flip: true },
    );
    if (!LOW) q.bar(WOOD, [0, 2.18, 0], [Math.cos(a0) * r * 0.97, 2.15, Math.sin(a0) * r * 0.97], 0.008, 4);
  }
  q.ball(WOOD, 0, 2.6, 0, 0.04, 8);
}
/** Open cardboard tray or shallow box of a colour, w by d, rim h. */
export function tray(q, col, x, y, z, w, d, h = 0.04, ry = 0) {
  const c = Math.cos(ry),
    s = Math.sin(ry);
  bx(q, col, x, y, z, w, 0.006, d, ry);
  for (const k of [-1, 1]) {
    bx(q, col, x + s * k * (d / 2), y, z + c * k * (d / 2), w, h, 0.006, ry);
    bx(q, col, x + c * k * (w / 2), y, z - s * k * (w / 2), 0.006, h, d, ry);
  }
  return q;
}
