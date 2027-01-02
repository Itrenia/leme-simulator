// Food, crockery and packs that look right from 30 cm: used by the canteen, the food row and the hostel. Every dish comes in bites that can be eaten one by one.
import * as T from '../../engine/three.module.min.js';
import { Build, painted, LOW, seg } from '../../engine/kit.js';
const PI = Math.PI,
  V = (x, y, z) => new T.Vector3(x, y, z),
  H = (n) => {
    const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
    return s - Math.floor(s);
  };
let glaze, soft, wet, clear;
/** Clear glass for things one holds. */ export const glassMat = () =>
  (clear ??= new T.MeshStandardMaterial({
    color: '#dcebee',
    transparent: true,
    opacity: 0.32,
    roughness: 0.06,
    metalness: 0.1,
    side: T.DoubleSide,
    depthWrite: false,
  }));
export const mats = () => ({
  glaze: (glaze ??= painted({ roughness: 0.3 }, 0)),
  soft: (soft ??= painted({ roughness: 0.7 }, 0.05)),
  wet: (wet ??= painted({ roughness: 0.18 }, 0)),
});

/** fine.k below 1: fewer triangles, for food that is only looked at from a metre or more. */
export const fine = { k: 1 };
// ---- shapes
/** Uneven lump: meat, dough, fruit. r = [rx, ry, rz]. */
export const lump = (b, c, x, y, z, r, s = 1, amp = 0.12, ry = 0, rx = 0, rz = 0) => {
  const n = LOW ? 7 : Math.round(14 * fine.k),
    m = LOW ? 4 : Math.round(8 * fine.k);
  b.sheet(
    c,
    Build.at(x, y, z, ry, rx, rz),
    n,
    m,
    (u, v, o) => {
      const t = u * PI * 2,
        p = v * PI,
        q = Math.sin(p),
        k = 1 + amp * q * (Math.sin(t * 2 + s * 1.7 + p * 3) + 0.6 * Math.sin(t * 3 - s + p * 5));
      o.set(Math.cos(t) * q * r[0] * k, Math.cos(p) * r[1] * k, Math.sin(t) * q * r[2] * k);
    },
    { loop: true, kind: 9 },
  );
  return b;
};
/** Sausage shape along z: beans, hotdogs, brinjal. Cheap. */
const rod = (b, c, x, y, z, r, l, ry = 0, rx = 0, flat = 1) => {
  const n = LOW ? 5 : fine.k < 1 ? 7 : 14,
    m = LOW ? 4 : fine.k < 1 ? 5 : 9;
  b.sheet(
    c,
    Build.at(x, y, z, ry, rx),
    n,
    m,
    (u, v, o) => {
      const t = u * PI * 2,
        e = v < 0.5 ? Math.min(1, (v * 2 * m) / 4) : Math.min(1, ((1 - v) * 2 * m) / 4),
        q = Math.sqrt(Math.max(0, 1 - (1 - e) ** 2)),
        k = (v - 0.5) * l;
      o.set(-Math.cos(t) * r * q, Math.sin(t) * r * q * flat, k);
    },
    { loop: true, kind: 9 },
  );
  return b;
};
/** Bent leaf or slice of cabbage. */
export const leaf = (b, c, x, y, z, w, l, bend, ry = 0, tilt = 0, s = 1) =>
  b.sheet(
    c,
    Build.at(x, y, z, ry, tilt),
    LOW ? 3 : fine.k < 1 ? 4 : 7,
    LOW ? 3 : fine.k < 1 ? 5 : 8,
    (u, v, o) => {
      const e = Math.sin(PI * Math.min(1, v * 0.92 + 0.06)) ** 0.6,
        a = u * 2 - 1;
      o.set(a * w * e, Math.abs(a) ** 2 * w * 0.35 + Math.sin(v * 3) * bend + Math.sin(a * 7 + v * 9 + s) * w * 0.07, (v - 0.5) * l);
    },
    { both: true, kind: 9 },
  );
/** Slice with a rounded back and a skin on it: chicken, char siew, duck. */
export const slice = (b, meat, skin, x, y, z, w, h, d, ry = 0, rz = 0) => {
  const n = LOW ? 5 : 12,
    O = [];
  for (let i = 0; i <= n; i++) {
    const a = PI * (i / n);
    O.push([Math.cos(a) * w * 0.5, Math.sin(a) ** 0.7 * h]);
  }
  const g = (k, y0) => {
    const s = new T.Shape(O.map(([p, q]) => new T.Vector2(p * k, q * k + y0)));
    const q = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
    q.translate(0, 0, -d / 2);
    return q;
  };
  b.add(g(0.94, 0), meat, x, y, z, ry, 0, rz);
  b.sheet(
    skin,
    Build.at(x, y, z, ry, 0, rz),
    1,
    n,
    (u, v, o) => {
      const a = PI * v;
      o.set(Math.cos(a) * w * 0.5, Math.sin(a) ** 0.7 * h, (0.5 - u) * d * 1.04);
    },
    { both: true, kind: 9 },
  );
};
const grains = (b, c, x, y, z, r, h, n, s) => {
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996,
      q = Math.sqrt((i + 0.5) / n),
      e = h * Math.sqrt(Math.max(0, 1 - (q * 0.97) ** 2));
    b.orb(
      c,
      Build.at(
        x + Math.cos(a) * r * q,
        y + e + 0.0008,
        z + Math.sin(a) * r * q,
        H(i + s) * 6.3,
        (H(i * 3 + s) - 0.5) * 0.9,
        0,
        [0.0014, 0.0012, 0.0034],
      ),
      1,
      5,
      3,
    );
  }
};
/** Rice, turned out of a bowl. Grain by grain. */
export const rice = (b, x, y, z, r = 0.052, h = 0.03, c = '#f4ecd2', s = 1, hi = c === '#eed58e' ? '#f6e4ac' : '#fffaf0') => {
  b.surface('plaster');
  b.sheet(
    c,
    Build.at(x, y, z),
    LOW ? 10 : 24,
    LOW ? 4 : 10,
    (u, v, o) => {
      const t = u * PI * 2,
        p = (v * PI) / 2,
        k = 1 + 0.035 * Math.sin(t * 5 + s) + 0.03 * Math.sin(p * 9 + t * 3);
      o.set(Math.cos(t) * Math.sin(p) ** 0.8 * r * k, Math.cos(p) ** 0.8 * h, Math.sin(t) * Math.sin(p) ** 0.8 * r * k);
    },
    { loop: true, kind: 1 },
  );
  if (!LOW && fine.k >= 1) {
    grains(b, hi, x, y, z, r * 1.02, h, 170, s);
    grains(b, c, x, y - 0.001, z, r * 1.06, h, 90, s + 9);
    for (let i = 0; i < 22; i++) {
      const a = i * 1.7 + s,
        q = r * (1.02 + H(i + s) * 0.24);
      b.orb('#fbf4e2', Build.at(x + Math.cos(a) * q, y + 0.002, z + Math.sin(a) * q, a * 2, 0, 0, [0.0014, 0.0012, 0.0034]), 1, 5, 3);
    }
  }
  b.surface();
  return b;
};
export const cucumber = (b, x, y, z, r = 0.017, ry = 0, rx = 0.2) => {
  b.cyl('#3f7a34', x, y, z, r, 0.0036, r, 10, ry, rx);
  b.cyl('#d5e8b0', x, y + 0.0003, z, r * 0.91, 0.0036, r * 0.91, 10, ry, rx);
  if (!LOW)
    for (let i = 0; i < 9; i++)
      b.orb(
        '#eef5d0',
        Build.at(x + Math.cos(i * 0.7) * r * 0.45, y + 0.0036, z + Math.sin(i * 0.7) * r * 0.45, i, 0, 0, [0.0012, 0.0006, 0.0024]),
        1,
        5,
        3,
      );
};
const herb = (b, x, y, z, s = 1, n = 6) => {
  for (let i = 0; i < (LOW ? 3 : n); i++) {
    const a = i * 1.1 + s;
    leaf(
      b,
      ['#4c8f36', '#5fa544', '#3d7a2c'][i % 3],
      x + Math.cos(a) * 0.008,
      y + 0.003 + i * 0.001,
      z + Math.sin(a) * 0.008,
      0.0055,
      0.014,
      0.002,
      a,
      -0.3,
      i,
    );
  }
};
const pool = (b, c, x, y, z, r, h = 0.003, s = 1) => {
  b.surface('glass');
  b.sheet(
    c,
    Build.at(x, y, z),
    LOW ? 12 : 30,
    4,
    (u, v, o) => {
      const t = u * PI * 2,
        p = (v * PI) / 2,
        k = 1 + 0.1 * Math.sin(t * 3 + s) + 0.05 * Math.sin(t * 7 - s);
      o.set(Math.cos(t) * Math.sin(p) * r * k, Math.cos(p) * h, Math.sin(t) * Math.sin(p) * r * k);
    },
    { loop: true, kind: 10 },
  );
  b.surface();
};
const noodles = (b, c, x, y, z, r, h, n, th = 0.0016, s = 1) => {
  b.surface('plastic');
  for (let i = 0; i < n; i++) {
    const P = [],
      a0 = H(i + s) * 6.3,
      q = 0.35 + H(i * 5 + s) * 0.62,
      k = LOW ? 5 : 8;
    for (let j = 0; j < k; j++) {
      const t = a0 + j * (0.55 + H(i * 7) * 0.35),
        e = r * q * (0.8 + 0.25 * Math.sin(j * 1.9 + i));
      P.push([x + Math.cos(t) * e, y + h * (1 - (e / r) ** 2) * (0.6 + 0.4 * H(i + j)) + (i % 5) * 0.0012, z + Math.sin(t) * e]);
    }
    b.tube(c, P, th, { seg: LOW ? -4 : fine.k < 1 ? -4 : -6, steps: LOW ? 5 : fine.k < 1 ? 7 : 14, caps: false });
  }
  b.surface();
};
const egg = (b, x, y, z, r = 0.036, s = 1) => {
  b.surface('plastic');
  b.sheet(
    '#fcfaf2',
    Build.at(x, y, z),
    LOW ? 12 : fine.k < 1 ? 18 : 30,
    fine.k < 1 ? 3 : 5,
    (u, v, o) => {
      const t = u * PI * 2,
        k = 1 + 0.13 * Math.sin(t * 3 + s) + 0.07 * Math.sin(t * 5 - s);
      o.set(Math.cos(t) * v * r * k, (1 - v ** 4) * 0.004 + Math.sin(t * 4 + v * 5) * 0.0007, Math.sin(t) * v * r * k);
    },
    { loop: true, kind: 9 },
  );
  for (let i = 0; i < (LOW ? 4 : fine.k < 1 ? 5 : 14); i++) {
    const a = i * 0.45 + s;
    lump(b, '#c98f4a', x + Math.cos(a) * r * 0.99, y + 0.0014, z + Math.sin(a) * r * 0.99, [0.0032, 0.0011, 0.0028], i);
  }
  b.orb(
    '#f0a218',
    Build.at(x + 0.004, y + 0.0035, z - 0.003, 0, 0, 0, [0.0125, 0.0085, 0.0125]),
    1,
    fine.k < 1 ? 12 : seg(10, 0.013),
    fine.k < 1 ? 6 : seg(10, 0.013) / 2,
  );
  b.surface();
};
const halfEgg = (b, x, y, z, ry = 0, tilt = 0.4) => {
  b.orb('#fbf8ee', Build.at(x, y, z, ry, tilt, 0, [0.017, 0.015, 0.023]), 1, seg(8, 0.02), seg(8, 0.02) / 2, 0, PI * 2, PI / 2, PI / 2);
  b.add(new T.CylinderGeometry(1, 1, 0.0006, LOW ? 10 : 26), '#fbf8ee', x, y, z, ry, tilt, 0, [0.017, 1, 0.023]);
  b.orb('#eda527', Build.at(x, y, z, ry, tilt, 0, [0.0098, 0.003, 0.011]), 1, 14, 6);
};
const wing = (b, x, y, z, ry = 0, c = '#a9612a') => {
  lump(b, c, x, y, z, [0.02, 0.013, 0.031], 3, 0.16, ry);
  lump(b, '#b8702f', x + Math.sin(ry + 1.2) * 0.026, y - 0.001, z + Math.cos(ry + 1.2) * 0.026, [0.011, 0.009, 0.029], 5, 0.16, ry + 1.2);
  lump(b, '#8f4c1e', x + Math.sin(ry + 2) * 0.044, y - 0.003, z + Math.cos(ry + 2) * 0.044, [0.006, 0.005, 0.016], 7, 0.2, ry + 2);
};

/** One piece of what lies in the trays of the economic rice stall. */
export const ING = {
  curry: {
    t: 'Curry chicken',
    p: 1.6,
    meat: 1,
    sauce: '#b5651a',
    n: 11,
    d: (b, x, y, z, s) => {
      if (s % 3 === 2) lump(b, '#e0b95a', x, y, z, [0.02, 0.015, 0.018], s, 0.1);
      else lump(b, ['#b3601f', '#a4521b', '#c1712a'][s % 3], x, y, z, [0.024, 0.017, 0.03], s, 0.17, s);
    },
  },
  pork: {
    t: 'Sweet sour pork',
    p: 1.5,
    meat: 1,
    sauce: '#c2361a',
    n: 14,
    d: (b, x, y, z, s) => {
      if (s % 4 === 1) leaf(b, '#3f8a34', x, y + 0.012, z, 0.014, 0.024, 0.006, s, 0.3, s);
      else if (s % 4 === 3) lump(b, '#f0c23c', x, y + 0.004, z, [0.013, 0.009, 0.013], s, 0.06);
      else lump(b, ['#c9421c', '#b83514'][s % 2], x, y, z, [0.019, 0.016, 0.021], s, 0.2, s);
    },
  },
  egg: { t: 'Fried egg', p: 0.6, n: 5, flat: 1, d: (b, x, y, z, s) => egg(b, x, y, z, 0.043, s) },
  sprouts: {
    t: 'Bean sprouts',
    p: 0.8,
    veg: 1,
    n: 52,
    d: (b, x, y, z, s) => {
      const a = s * 2.1,
        P = [
          [-0.024, 0, 0],
          [-0.008, 0.006 + H(s) * 0.006, 0.004],
          [0.008, 0.004, -0.004],
          [0.024, 0.008 * H(s + 3), 0],
        ].map(([p, q, r]) => [x + p * Math.cos(a) - r * Math.sin(a), y + q, z + p * Math.sin(a) + r * Math.cos(a)]);
      b.tube('#f6f1df', P, 0.0021, { seg: fine.k < 1 ? -3 : -5, steps: LOW || fine.k < 1 ? 4 : 8, caps: false });
      if (fine.k >= 1 || s % 2) lump(b, '#e8c24a', P[3][0], P[3][1] + 0.001, P[3][2], [0.0044, 0.0032, 0.0032], s, 0, a);
    },
  },
  kangkong: {
    t: 'Kangkong',
    p: 0.9,
    veg: 1,
    sauce: '#5b3a1c',
    n: 26,
    d: (b, x, y, z, s) => {
      const a = s * 1.9;
      if (s % 3) leaf(b, ['#2f6b28', '#3c7f31', '#265a22'][s % 3], x, y + 0.004, z, 0.011, 0.046, 0.007, a, 0.12, s);
      else
        b.tube(
          '#7fae52',
          [
            [x - Math.cos(a) * 0.026, y, z - Math.sin(a) * 0.026],
            [x, y + 0.008, z],
            [x + Math.cos(a) * 0.026, y + 0.002, z + Math.sin(a) * 0.026],
          ],
          0.0032,
          { seg: fine.k < 1 ? -5 : -8, steps: 5, caps: false },
        );
      if (s % 9 === 4) lump(b, '#c42f1c', x, y + 0.012, z, [0.0045, 0.002, 0.008], s, 0.05, a);
    },
  },
  cabbage: {
    t: 'The cabbage',
    p: 0.7,
    veg: 1,
    n: 24,
    d: (b, x, y, z, s) => {
      leaf(b, ['#e9efc4', '#d6e6a4', '#f3f3da', '#c3d98a'][s % 4], x, y + 0.004, z, 0.018, 0.036, 0.01, s * 1.3, (H(s) - 0.5) * 0.7, s);
      if (s % 6 === 5) lump(b, '#e07a2a', x, y + 0.012, z, [0.0024, 0.002, 0.016], s, 0, s);
    },
  },
  fish: {
    t: 'One whole small fish',
    p: 4.9,
    meat: 1,
    sauce: '#7a4a1c',
    n: 2,
    whole: 1,
    d: (b, x, y, z, s, ry = PI / 2 + 0.1) => {
      const n = LOW ? 8 : 20,
        m = LOW ? 8 : 20,
        c = Math.cos(ry),
        q = Math.sin(ry);
      b.surface('plastic');
      b.sheet(
        '#c08a52',
        Build.at(x, y + 0.012, z, ry),
        n,
        m,
        (u, v, o) => {
          const t = u * PI * 2,
            w =
              v < 0.8
                ? Math.sin(Math.min(1, v * 1.35 + 0.02) * PI * 0.56 + 0.06) * (1 - v * 0.55)
                : 0.44 * (1 - (v - 0.8) * 2.6) ** 1.2 + 0.05;
          o.set(Math.cos(t) * w * 0.034, Math.sin(t) * w * 0.017, -(v - 0.45) * 0.2);
        },
        { loop: true, flip: true },
      );
      for (const k of [-1, 1]) leaf(b, '#a06a34', x - q * 0.118, y + 0.012, z - c * 0.118, 0.012, 0.036, 0.003, ry + k * 0.5, 0, k);
      for (let i = 0; i < 4; i++)
        b.box(
          '#6b3f1a',
          x + q * (0.034 - i * 0.024),
          y + 0.0265 - i * 0.0009,
          z + c * (0.034 - i * 0.024),
          0.036 - i * 0.004,
          0.0016,
          0.0032,
          ry + 0.45,
          0,
          0,
          0,
        );
      b.orb('#f5efe0', Build.at(x + q * 0.07 + c * 0.009, y + 0.023, z + c * 0.07 - q * 0.009), 0.0038, 10, 6);
      b.orb('#1a1a1a', Build.at(x + q * 0.07 + c * 0.009, y + 0.0254, z + c * 0.07 - q * 0.009), 0.0021, 8, 5);
      b.surface();
      herb(b, x, y + 0.03, z, s, 7);
    },
  },
  tofu: {
    t: 'Tofu',
    p: 0.8,
    sauce: '#8a3d12',
    n: 9,
    d: (b, x, y, z, s) => {
      b.box('#f1dfb4', x, y - 0.008, z, 0.032, 0.021, 0.028, s);
      b.box('#d69a4c', x, y + 0.012, z, 0.0326, 0.0026, 0.0286, s);
      if (s % 2) herb(b, x, y + 0.014, z, s, 3);
    },
  },
  brinjal: {
    t: 'Brinjal',
    p: 1.0,
    veg: 1,
    sauce: '#7a2a16',
    n: 9,
    d: (b, x, y, z, s) => {
      rod(b, '#4b2550', x, y, z, 0.0125, 0.066, s * 0.4, 0, 0.62);
      rod(b, '#c99a5c', x, y + 0.0048, z, 0.0106, 0.06, s * 0.4, 0, 0.4);
      lump(b, '#a5281a', x, y + 0.009, z, [0.008, 0.0022, 0.017], s, 0.2, s * 0.4);
    },
  },
  sausage: {
    t: 'Hotdog',
    p: 0.8,
    meat: 1,
    n: 10,
    d: (b, x, y, z, s) => {
      rod(b, '#b5472c', x, y, z, 0.0095, 0.068, 1.4 + (H(s) - 0.5) * 0.5);
      for (let i = -1; i < 2; i++) b.box('#7f2a18', x + i * 0.014, y + 0.0086, z, 0.0022, 0.0014, 0.012, 0.5, 0, 0, 0);
    },
  },
  longbean: {
    t: 'Long beans',
    p: 0.8,
    veg: 1,
    n: 44,
    d: (b, x, y, z, s) => {
      rod(b, ['#4d8f34', '#5fa23e', '#3e7b2c'][s % 3], x, y, z, 0.0035, 0.037, s * 2.3, (H(s) - 0.5) * 0.4);
      if (s % 7 === 3) lump(b, '#5a3320', x, y + 0.004, z, [0.004, 0.003, 0.004], s);
    },
  },
  potato: {
    t: 'Curry potato',
    p: 0.7,
    veg: 1,
    sauce: '#c98a2c',
    n: 11,
    d: (b, x, y, z, s) => lump(b, ['#e3bb5c', '#d9ab46', '#edca74'][s % 3], x, y, z, [0.019, 0.015, 0.022], s, 0.09, s),
  },
  luncheon: {
    t: 'Luncheon meat',
    p: 0.9,
    meat: 1,
    n: 9,
    d: (b, x, y, z, s) => {
      b.rbox('#cf7a62', x, y - 0.002, z, 0.036, 0.009, 0.05, 0.004, s * 0.3, (H(s) - 0.4) * 0.5);
      b.rbox('#a34d34', x, y - 0.0014, z, 0.0366, 0.0078, 0.0506, 0.004, s * 0.3, (H(s) - 0.4) * 0.5);
    },
  },
  broccoli: {
    t: 'Broccoli',
    p: 1.0,
    veg: 1,
    n: 11,
    d: (b, x, y, z, s) => {
      b.cyl('#a7c878', x, y - 0.012, z, 0.006, 0.018, 0.008, 7);
      for (let i = 0; i < (LOW ? 4 : fine.k < 1 ? 6 : 9); i++) {
        const a = i * 2.4,
          q = Math.sqrt(i / 9) * 0.013;
        lump(
          b,
          ['#2f6f2a', '#3b8033', '#28611f'][i % 3],
          x + Math.cos(a) * q,
          y + 0.012 - q * 0.4,
          z + Math.sin(a) * q,
          [0.0078, 0.0066, 0.0078],
          i + s,
          0.3,
        );
      }
    },
  },
  prawn: {
    t: 'Sambal prawns',
    p: 2.2,
    meat: 1,
    sauce: '#a3260f',
    n: 10,
    d: (b, x, y, z, s) => {
      const P = [];
      for (let i = 0; i < 6; i++) {
        const a = i * 0.75 + s;
        P.push([x + Math.cos(a) * 0.014, y + 0.004, z + Math.sin(a) * 0.014]);
      }
      b.surface('plastic');
      b.tube('#ec8c55', P, (t) => 0.0082 * (1 - t * 0.62), { seg: LOW || fine.k < 1 ? -7 : -14, steps: LOW ? 6 : fine.k < 1 ? 8 : 16 });
      b.surface();
      const e = s + 3.75;
      for (const k of [-0.4, 0.4])
        leaf(b, '#e0522a', x + Math.cos(e) * 0.018, y + 0.005, z + Math.sin(e) * 0.018, 0.005, 0.016, 0.001, -e + k, 0, s);
    },
  },
  beehoon: {
    t: 'Bee hoon',
    p: 1.5,
    n: 1,
    whole: 1,
    d: (b, x, y, z, s) => {
      noodles(b, '#efe2bc', x, y - 0.006, z, 0.085, 0.03, LOW ? 26 : fine.k < 1 ? 50 : 90, 0.0011, s);
      noodles(b, '#e3cf98', x + 0.02, y - 0.004, z, 0.09, 0.03, LOW ? 12 : 40, 0.0011, s + 40);
      for (let i = 0; i < 12; i++)
        leaf(
          b,
          i % 3 ? '#8fbf52' : '#e07a2a',
          x + (H(i) - 0.5) * 0.14,
          y + 0.022,
          z + (H(i + 9) - 0.5) * 0.1,
          0.004,
          0.022,
          0.003,
          i,
          0,
          i,
        );
    },
  },
};
export const MENU = Object.keys(ING);
/** A full tray of one dish, w by d metres. Middle of its bottom at x, y, z. */
export const heap = (b, key, x, y, z, w, d, ry = 0) => {
  const q = ING[key],
    c = Math.cos(ry),
    s = Math.sin(ry),
    P = (u, v) => [x + u * c + v * s, z - u * s + v * c];
  b.surface('brushed');
  const t = 0.004,
    o = [
      [-w / 2, -d / 2],
      [w / 2, -d / 2],
      [w / 2, d / 2],
      [-w / 2, d / 2],
    ].map(([a, e]) => {
      const [X, Z] = P(a, e);
      return [X, y, Z];
    });
  b.sweep(
    '#c5cacb',
    [
      [0, 0],
      [0, 0.05],
      [0.012, 0.054],
      [0.012, 0.05],
      [t, 0.046],
      [t, 0],
    ],
    o.slice().reverse(),
    { closed: true },
  );
  b.box('#b9bfc1', x, y, z, w, 0.004, d, ry, 0, 0, 0);
  b.surface();
  if (q.sauce) {
    b.surface('glass');
    b.box(q.sauce, x, y + 0.004, z, w - 0.008, 0.022, d - 0.008, ry, 0, 0, 0);
    b.surface();
  }
  const A = (w * d) / 0.09,
    n = Math.max(1, Math.round(q.n * (q.whole ? 1 : A * (LOW ? 1.1 : 2.1)))),
    k = q.whole ? 1 : q.flat ? 1.05 : 1.35;
  for (let i = 0; i < n; i++) {
    const g = Math.sqrt((i + 0.5) / n),
      a = i * 2.39996,
      m = q.whole ? 0 : 1,
      u = q.whole ? (i - (n - 1) / 2) * w * 0.44 : Math.max(-0.9, Math.min(0.9, Math.cos(a) * g * k)) * (w / 2 - 0.028),
      v = m * Math.max(-0.86, Math.min(0.86, Math.sin(a) * g * k)) * (d / 2 - 0.026),
      [X, Z] = P(u, v);
    q.d(
      b,
      X,
      y + (q.sauce ? 0.028 : 0.02) + m * (1 - g) * 0.026 + (q.flat ? i * 0.002 : 0),
      Z,
      i + 1,
      q.whole ? ry + (PI / 2) * 0 + 0.12 : undefined,
    );
  }
  return b;
};

// ---- crockery. Origin in the middle of the underside
const RIM = { round: '#c0452e', halal: '#1f7a63', cafe: '#2b2f31', none: null };
export const plateGeo = (b, r = 0.12, rim = 'round', c = '#fbfaf5') => {
  const k = r / 0.12;
  b.surface('plastic');
  b.lathe(
    c,
    [
      [0, 0.0015],
      [0.06, 0.0015],
      [0.062, 0],
      [0.066, 0],
      [0.068, 0.003],
      [0.098, 0.012],
      [0.118, 0.0205],
      [0.12, 0.022],
      [0.119, 0.0238],
      [0.116, 0.0236],
      [0.096, 0.0165],
      [0.07, 0.0078],
      [0.06, 0.0066],
      [0, 0.0062],
    ].map(([a, h]) => [a * k, h]),
    0,
    0,
    0,
    { seg: 20 },
  );
  if (RIM[rim])
    b.lathe(
      RIM[rim],
      [
        [0.1078, 0.0213],
        [0.1118, 0.0231],
      ].map(([a, h]) => [a * k, h]),
      0,
      0,
      0,
      { seg: 20, inside: true },
    );
  b.surface();
  return b;
};
export const bowlGeo = (b, r = 0.085, h = 0.068, c = '#fbfaf5', rim = 'round') => {
  b.surface('plastic');
  b.lathe(
    c,
    [
      [0, 0.004],
      [r * 0.4, 0.004],
      [r * 0.4, 0],
      [r * 0.46, 0],
      [r * 0.48, 0.006],
      [r * 0.72, h * 0.3],
      [r * 0.92, h * 0.68],
      [r, h * 0.985],
      [r * 0.99, h],
      [r * 0.965, h * 0.985],
      [r * 0.88, h * 0.68],
      [r * 0.68, h * 0.33],
      [r * 0.4, 0.0125],
      [0, 0.011],
    ],
    0,
    0,
    0,
    { seg: 20 },
  );
  if (RIM[rim])
    b.lathe(
      RIM[rim],
      [
        [r * 0.968, h * 0.8],
        [r * 0.984, h * 0.86],
      ],
      0,
      0,
      0,
      { seg: 20 },
    );
  b.surface();
  return b;
};
export const saucerGeo = (b, c = '#fbfaf5') =>
  b
    .surface('plastic')
    .lathe(
      c,
      [
        [0, 0],
        [0.026, 0],
        [0.036, 0.007],
        [0.042, 0.0175],
        [0.0408, 0.0185],
        [0.034, 0.009],
        [0.025, 0.0032],
        [0, 0.003],
      ],
      0,
      0,
      0,
      { seg: 16 },
    )
    .surface();
export const mugGeo = (b, c = '#f4f0e2', leafC = '#2f7a4d', r = 0.036, h = 0.078) => {
  b.surface('plastic');
  b.lathe(
    c,
    [
      [0, 0.003],
      [r * 0.7, 0.003],
      [r * 0.7, 0],
      [r * 0.8, 0],
      [r * 0.9, 0.008],
      [r, h * 0.5],
      [r * 1.12, h],
      [r * 1.05, h + 0.001],
      [r * 0.92, h * 0.5],
      [r * 0.8, 0.012],
      [0, 0.009],
    ],
    0,
    0,
    0,
    { seg: 18 },
  );
  b.tube(
    c,
    [
      [r * 0.98, h * 0.78, 0],
      [r * 1.75, h * 0.76, 0],
      [r * 1.8, h * 0.4, 0],
      [r * 0.95, h * 0.24, 0],
    ],
    0.0052,
    { seg: 8 },
  );
  if (leafC) {
    b.lathe(
      leafC,
      [
        [r * 1.09, h * 0.86],
        [r * 1.125, h * 0.92],
      ],
      0,
      0,
      0,
      { seg: 18 },
    );
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047 + 0.5;
      b.sheet(
        leafC,
        Build.at(0, h * 0.55, 0, a, 0, i % 2 ? 0.5 : -0.5),
        4,
        5,
        (u, v, o) => {
          const e = Math.sin(v * PI) * 0.007 * (u * 2 - 1);
          const R = r * 1.075;
          o.set(Math.sin(e / R) * R, (v - 0.5) * 0.024, Math.cos(e / R) * R);
        },
        { kind: 9, both: true },
      );
    }
  }
  b.surface();
  return b;
};
export const glassGeo = (b, r = 0.034, h = 0.125, c = '#dfeef0') =>
  b
    .surface('glass')
    .lathe(
      c,
      [
        [0, 0.007],
        [r * 0.8, 0.007],
        [r * 0.84, 0],
        [r * 0.9, 0.002],
        [r, h],
        [r * 0.95, h],
        [r * 0.82, 0.012],
        [0, 0.0105],
      ],
      0,
      0,
      0,
      { seg: 16 },
    )
    .surface();
/** Cafeteria tray with a raised rim. The rim is a child that does not count for the physics: things stand IN it. */
export const trayMesh = (c = '#8c4a34', w = 0.42, d = 0.31) => {
  const b = new Build(),
    q = new Build(),
    R = 0.035,
    n = LOW ? 3 : 8,
    O = [];
  for (const [x, z, a] of [
    [1, 1, 0],
    [-1, 1, 1],
    [-1, -1, 2],
    [1, -1, 3],
  ])
    for (let i = 0; i <= n; i++) {
      const t = ((a + i / n) * PI) / 2;
      O.push([x * (w / 2 - R) + Math.cos(t) * R, z * (d / 2 - R) + Math.sin(t) * R]);
    }
  b.surface('plastic').prism(c, O, 0, 0, 0, 0.007, { bevel: 0.002 });
  q.surface('plastic').sweep(
    c,
    [
      [0, 0.003],
      [-0.005, 0.003],
      [-0.014, 0.017],
      [-0.02, 0.0195],
      [-0.02, 0.0165],
      [-0.015, 0.0135],
      [-0.004, 0],
    ].map(([a, h]) => [-a * -1, h]),
    O.map(([x, z]) => [x, 0, z]),
    { closed: true, smooth: true },
  );
  const m = b.mesh(mats().soft),
    k = q.mesh(mats().soft);
  k.userData.hull = true;
  m.add(k);
  return m;
};
export const spoonGeo = (b, c = '#d5dadb', kind = 'spoon') => {
  b.surface('metal');
  const L = 0.18;
  if (kind === 'chopsticks') {
    b.surface('timber');
    for (const s of [-1, 1]) b.bar('#a5622e', [s * 0.004, 0.003, -0.12], [s * 0.0065, 0.004, 0.11], 0.0019, 6, 0.0034);
    return b.surface();
  }
  b.sheet(
    c,
    Build.at(0, 0.002, 0),
    4,
    14,
    (u, v, o) => {
      const w = 0.0034 + 0.0035 * v ** 2;
      o.set((u - 0.5) * 2 * w, Math.sin(v * 2.6) * 0.008 + 0.0015 * (1 - (u * 2 - 1) ** 2), (v - 0.28) * L);
    },
    { both: true },
  );
  if (kind === 'spoon')
    b.sheet(
      c,
      Build.at(0, 0.0055, -0.076),
      LOW ? 8 : 18,
      6,
      (u, v, o) => {
        const t = u * PI * 2;
        o.set(Math.cos(t) * v * 0.0195, v ** 2 * 0.007 - 0.004, Math.sin(t) * v * 0.029);
      },
      { loop: true, both: true },
    );
  else {
    b.box(c, 0, 0.002, -0.058, 0.021, 0.0018, 0.016, 0, 0.1);
    for (let i = 0; i < 4; i++) b.bar(c, [-0.009 + i * 0.006, 0.003, -0.062], [-0.0088 + i * 0.0059, 0.007, -0.108], 0.0014, 5, 0.0008);
  }
  return b.surface();
};
export const tissueGeo = (b, c = '#3fa7c4') => {
  b.surface('plastic').rbox('#f6f6f2', 0, 0, 0, 0.108, 0.024, 0.072, 0.008);
  b.rbox(c, 0, 0.0004, 0, 0.044, 0.0244, 0.0728, 0.008);
  b.box('#ffffff', 0, 0.0236, 0.012, 0.09, 0.0016, 0.006, 0, 0, 0, 0);
  leaf(b, '#ffffff', 0.012, 0.027, 0.01, 0.014, 0.022, 0.006, 0.6, -0.5, 2);
  return b.surface();
};

// ---- dishes: [plate, bites]. draw(k) puts bite k of n into b
const D = {
  chicken: {
    t: 'chicken rice',
    n: 6,
    plate: (b) => {
      plateGeo(b);
      pool(b, '#5b3a18', 0.03, 0.0066, 0.005, 0.05, 0.0018);
    },
    draw: (b, k, o) => {
      const st = o.style === 'steamed',
        skin = st ? '#efdba4' : '#a0521f',
        meat = '#f3e6cc';
      if (k < 3) {
        const a = -0.5 + k * 0.62;
        rice(b, -0.036 + Math.sin(a * 2) * 0.014, 0.0066, -0.018 + k * 0.021, 0.031, 0.027 - k * 0.003, '#eed58e', k);
        return;
      }
      for (let i = 0; i < 3; i++) {
        const j = (k - 3) * 3 + i,
          v = -0.052 + j * 0.0125;
        slice(
          b,
          meat,
          skin,
          0.034 + Math.sin(j) * 0.002,
          0.0085,
          v,
          0.052,
          0.019 + Math.sin(j * 0.7) * 0.002,
          0.0105,
          0.08 * Math.sin(j * 3),
          0.1,
        );
      }
      cucumber(b, 0.066, 0.008, -0.05 + (k - 3) * 0.028, 0.0165, k, -0.35);
      cucumber(b, 0.071, 0.011, -0.038 + (k - 3) * 0.028, 0.0165, k, -0.35);
      if (k === 4) herb(b, 0.03, 0.03, 0.006, 2, 10);
    },
  },
  caifan: {
    t: 'economic rice',
    n: 6,
    plate: (b, o) => {
      plateGeo(b);
      for (const [i, q] of o.items.entries())
        if (ING[q].sauce) pool(b, ING[q].sauce, [0.045, 0.005, -0.045][i] ?? 0, 0.0068, [-0.02, 0.05, -0.02][i] ?? 0, 0.038, 0.0022, i);
    },
    draw: (b, k, o) => {
      if (k < 2) return rice(b, k ? 0.018 : -0.02, 0.0066, -0.03, 0.036, 0.03, '#f8f5ec', k);
      const i = k - 2,
        q = o.items[i % o.items.length],
        [x, z] = [
          [0.052, 0.012],
          [-0.048, 0.022],
          [0.004, 0.056],
          [0, 0.03],
        ][i],
        g = ING[q];
      if (i >= o.items.length) return;
      const n = g.whole ? 1 : g.flat ? 1 : Math.min(10, Math.max(4, Math.round(g.n * 0.42)));
      for (let j = 0; j < n; j++) {
        const a = j * 2.4,
          r = Math.sqrt(j / n) * 0.029;
        g.d(b, x + Math.cos(a) * r, 0.0135 + (1 - j / n) * 0.012, z + Math.sin(a) * r, j + 2, 0.4);
      }
    },
  },
  nasi: {
    t: 'nasi lemak',
    n: 6,
    rim: 'halal',
    plate: (b) => {
      plateGeo(b, 0.12, 'halal');
      leaf(b, '#3d7a34', 0, 0.0085, 0, 0.082, 0.2, 0.001, 0.5, 0, 3);
    },
    draw: (b, k) => {
      if (k < 2) return rice(b, k ? -0.012 : -0.04, 0.011, k ? -0.036 : -0.016, 0.034, 0.03, '#f5efdd', k + 4);
      if (k === 2) {
        lump(b, '#8f2413', -0.01, 0.016, 0.026, [0.026, 0.008, 0.02], 3, 0.16);
        pool(b, '#a5321a', -0.01, 0.0118, 0.028, 0.032, 0.002);
        return;
      }
      if (k === 3) {
        for (let i = 0; i < (LOW ? 12 : 30); i++)
          lump(
            b,
            i % 2 ? '#b58a52' : '#8a5a2c',
            0.052 + (H(i) - 0.5) * 0.034,
            0.013 + H(i + 5) * 0.008,
            0.042 + (H(i + 9) - 0.5) * 0.034,
            [0.0016, 0.0016, 0.012],
            i,
            0.1,
            i * 1.3,
          );
        for (let i = 0; i < 12; i++)
          b.orb(
            '#b5682f',
            Build.at(0.046 + (H(i + 2) - 0.5) * 0.034, 0.019, 0.04 + (H(i + 7) - 0.5) * 0.034, i, 0, 0, [0.0044, 0.0038, 0.006]),
            1,
            LOW ? 6 : 10,
            LOW ? 4 : 6,
          );
        return;
      }
      if (k === 4) {
        halfEgg(b, 0.02, 0.026, 0.066, 0.6, -0.3);
        for (let i = 0; i < 4; i++) cucumber(b, -0.052 + i * 0.012, 0.013 + i * 0.002, 0.062 - i * 0.004, 0.016, i, -0.3);
        return;
      }
      wing(b, 0.048, 0.026, -0.022, 0.5);
    },
  },
  penyet: {
    t: 'ayam penyet',
    n: 5,
    rim: 'halal',
    plate: (b) => plateGeo(b, 0.12, 'halal'),
    draw: (b, k) => {
      if (k < 2) return rice(b, k ? -0.012 : -0.045, 0.0066, k ? -0.04 : -0.016, 0.034, 0.03, '#f8f5ec', k);
      if (k < 4) {
        lump(b, k === 2 ? '#a95d22' : '#b86d2c', k === 2 ? 0.036 : 0.05, 0.024, k === 2 ? -0.018 : 0.026, [0.026, 0.017, 0.03], k, 0.2, k);
        for (let i = 0; i < 26; i++)
          lump(
            b,
            '#d9a04e',
            0.043 + (H(i + k) - 0.5) * 0.06,
            0.04,
            (k === 2 ? -0.016 : 0.026) + (H(i + 40) - 0.5) * 0.05,
            [0.003, 0.0024, 0.004],
            i,
            0.3,
          );
        return;
      }
      lump(b, '#a3240f', -0.03, 0.015, 0.05, [0.022, 0.008, 0.017], 5, 0.16);
      for (let i = 0; i < 4; i++) cucumber(b, 0.008 + i * 0.011, 0.01 + i * 0.002, 0.07, 0.016, i, -0.3);
    },
  },
  western: {
    t: 'chicken chop',
    n: 6,
    plate: (b, o) => {
      plateGeo(b, 0.135, 'cafe');
      pool(b, o.style === 'mushroom' ? '#a88a62' : '#3a2413', 0.012, 0.0072, 0.022, 0.062, 0.0035);
    },
    draw: (b, k, o) => {
      const s = o.style === 'mushroom';
      if (k < 3) {
        const x = -0.028 + k * 0.036;
        b.surface('plastic');
        lump(b, ['#b06a2c', '#a55f26', '#b97434'][k], x, 0.022, 0.024, [0.0215, 0.0115, 0.036], k + 4, 0.11);
        b.surface();
        lump(b, s ? '#c7ab80' : '#2e1a0d', x, 0.033, 0.018, [0.016, 0.0032, 0.02], k, 0.26);
        if (s)
          for (let i = 0; i < 3; i++)
            lump(b, '#8a6b48', x + (H(i + k) - 0.5) * 0.026, 0.037, 0.015 + (H(i + 6) - 0.5) * 0.034, [0.006, 0.0022, 0.004], i);
        return;
      }
      if (k < 5) {
        for (let i = 0; i < 9; i++) {
          const a = i * 1.9 + k;
          b.rbox(
            ['#eebf55', '#e6ad3e', '#f3cd70'][i % 3],
            -0.05 + (k - 3) * 0.034 + (H(i + k) - 0.5) * 0.026,
            0.0085 + i * 0.0032,
            -0.056 + (H(i + 20) - 0.5) * 0.026,
            0.0082,
            0.0082,
            0.052 + H(i) * 0.016,
            0.0014,
            a,
            (H(i + 3) - 0.5) * 0.3,
          );
        }
        return;
      }
      for (let i = 0; i < (LOW ? 10 : 26); i++)
        leaf(
          b,
          ['#eef2dc', '#dfe8c0', '#e8854a', '#b490b8'][i % 4],
          0.058 + (H(i) - 0.5) * 0.04,
          0.013 + H(i + 3) * 0.013,
          -0.052 + (H(i + 8) - 0.5) * 0.036,
          0.0028,
          0.02,
          0.003,
          i * 1.7,
          0,
          i,
        );
      lump(b, '#f7f1dc', 0.058, 0.018, -0.052, [0.018, 0.008, 0.016], 2, 0.2);
    },
  },
  noodles: {
    t: 'noodles',
    n: 6,
    soup: 1,
    bowl: 1,
    plate: (b, o) => bowlGeo(b, 0.098, 0.076, o.halal ? '#e9f0ec' : '#fbfaf5', o.halal ? 'halal' : 'round'),
    draw: (b, k, o) => {
      const st = o.style,
        y = 0.046,
        ny = { ban: '#f0dca0', bcm: '#eec95e', laksa: '#f7f1e2', wanton: '#efcf6e', mee: '#e0a23a' }[st] ?? '#f0dca0';
      if (k < 3) {
        noodles(
          b,
          ny,
          Math.cos(k * 2.1) * 0.02,
          y - 0.012,
          Math.sin(k * 2.1) * 0.02,
          0.052,
          0.024,
          LOW ? 9 : fine.k < 1 ? 14 : 26,
          st === 'laksa' ? 0.0026 : st === 'ban' ? 0.0023 : 0.0016,
          k * 30,
        );
        return;
      }
      const p = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];
      if (k === 3) {
        if (st === 'bcm' || st === 'ban') {
          for (let i = 0; i < 16; i++)
            lump(
              b,
              '#8a5a3a',
              0.03 + (H(i) - 0.5) * 0.034,
              y + 0.012 + H(i + 4) * 0.004,
              0.018 + (H(i + 8) - 0.5) * 0.034,
              [0.0052, 0.0036, 0.005],
              i,
              0.3,
            );
        } else
          for (let i = 0; i < 4; i++) {
            const [x, z] = p(0.2 + i * 0.4, 0.043);
            slice(b, '#e9b8a0', '#a32a20', x, y + 0.008, z, 0.036, 0.013, 0.005, i * 0.4 + 0.6, 0.4);
          }
        return;
      }
      if (k === 4) {
        if (st === 'laksa')
          for (let i = 0; i < 3; i++) {
            const [x, z] = p(2.2 + i * 0.7, 0.042);
            ING.prawn.d(b, x, y + 0.009, z, i * 2 + 1);
          }
        else
          for (let i = 0; i < 4; i++) {
            const [x, z] = p(2.1 + i * 0.55, 0.05);
            lump(b, '#f6f2e6', x, y + 0.009, z, [0.0125, 0.0115, 0.0125], i, 0.02);
          }
        return;
      }
      if (st === 'ban' || st === 'laksa') {
        halfEgg(b, -0.01, y + 0.018, -0.044, 0.3, 0.3);
        halfEgg(b, 0.028, y + 0.018, -0.036, -0.4, 0.3);
      }
      for (let i = 0; i < 6; i++)
        leaf(
          b,
          ['#3a8a34', '#4f9f42'][i % 2],
          -0.03 + i * 0.006,
          y + 0.012,
          0.0 + (i % 3) * 0.008,
          0.009,
          0.05,
          0.005,
          0.6 + i * 0.3,
          0,
          i,
        );
      for (let i = 0; i < 9; i++)
        b.lathe(
          '#7dbb52',
          [
            [0.0024, 0],
            [0.0038, 0],
            [0.0038, 0.0024],
            [0.0024, 0.0024],
          ],
          (H(i) - 0.5) * 0.07,
          y + 0.0175,
          (H(i + 5) - 0.5) * 0.07,
          { seg: 8 },
        );
    },
  },
  mala: {
    t: 'mala xiang guo',
    n: 6,
    plate: (b) => bowlGeo(b, 0.112, 0.06, '#2d2f30', 'none'),
    draw: (b, k) => {
      const L = ['broccoli', 'potato', 'luncheon', 'cabbage', 'prawn', 'tofu', 'kangkong', 'sausage'];
      for (let i = 0; i < (LOW ? 3 : 6); i++) {
        const a = k * 1.05 + i * 0.35,
          r = 0.018 + (i % 3) * 0.024,
          q = ING[L[(k + i * 3) % 8]];
        q.d(b, Math.cos(a) * r, 0.044 + (0.075 - r) * 0.24, Math.sin(a) * r, i + k * 3 + 1);
      }
      for (let i = 0; i < 5; i++) {
        const a = k * 1.05 + H(i + k) * 1.05,
          r = 0.02 + H(i * 3 + k) * 0.05;
        lump(b, '#a3160e', Math.cos(a) * r, 0.066 + (0.07 - r) * 0.16, Math.sin(a) * r, [0.0038, 0.0032, 0.013], i, 0.1, i * 2);
        if (!LOW)
          for (let j = 0; j < 4; j++)
            b.orb(
              '#f2e3b8',
              Build.at(
                Math.cos(a) * r + (H(j + i) - 0.5) * 0.02,
                0.07 + (0.07 - r) * 0.16,
                Math.sin(a) * r + (H(j * 5 + i) - 0.5) * 0.02,
                0,
                0,
                0,
                [0.0011, 0.0009, 0.0018],
              ),
              1,
              6,
              4,
            );
      }
    },
  },
  sandwich: {
    t: 'sandwich',
    n: 4,
    plate: (b) => {
      plateGeo(b, 0.105, 'cafe', '#eef1ec');
    },
    draw: (b, k, o) => {
      const f = { tuna: ['#e8d3b0', '#f2c84a', '#7fae4a'], egg: ['#f5e07a', '#f7ecae', '#dfe9c0'] }[o.style] ?? [
          '#e8d3b0',
          '#f2c84a',
          '#7fae4a',
        ],
        s = k > 1 ? 1 : -1,
        q = k % 2,
        tri = [
          [-0.05, 0.03],
          [0.05, 0.03],
          [0, -0.03],
        ],
        cut = q
          ? [
              [0, 0.03],
              [0.05, 0.03],
              [0, -0.03],
            ]
          : [
              [-0.05, 0.03],
              [0, 0.03],
              [0, -0.03],
            ];
      void tri;
      const at = (c, y, h, k2, r = 0.003) =>
        b.prism(
          c,
          cut.map(([a, d]) => [a * k2 * s, d * k2 * s]),
          0,
          y,
          s * 0.026,
          h,
          { bevel: r },
        );
      at('#c98d4a', 0.008, 0.013, 1.02);
      at('#f7ecd2', 0.0086, 0.0134, 0.985);
      for (let i = 0; i < 6; i++)
        leaf(
          b,
          i % 2 ? f[2] : '#5d9a3e',
          (q ? 1 : -1) * s * (0.008 + i * 0.006),
          0.024,
          s * (0.05 - i * 0.003),
          0.012,
          0.024,
          0.003,
          i,
          0,
          i,
        );
      at(f[0], 0.025, 0.012, 0.97, 0.004);
      at(f[1], 0.037, 0.003, 1);
      at('#c98d4a', 0.041, 0.013, 1.02);
      at('#f7ecd2', 0.0404, 0.0125, 0.985);
    },
  },
  katsu: {
    t: 'katsu don',
    n: 6,
    plate: (b) => bowlGeo(b, 0.09, 0.07, '#3a2a26', 'none'),
    draw: (b, k) => {
      if (k < 2) return rice(b, k ? 0.026 : -0.026, 0.026, 0, 0.044, 0.03, '#f8f5ec', k);
      if (k === 2) {
        egg(b, 0.02, 0.056, -0.034, 0.036, 3);
        return;
      }
      const i = k - 3;
      for (let j = 0; j < 2; j++) {
        const x = -0.04 + (i * 2 + j) * 0.0165;
        b.rbox('#f5e9d2', x, 0.055, 0.012, 0.0115, 0.017, 0.06, 0.004, 0.12, 0, 0.25);
        for (let q = 0; q < (LOW ? 6 : 20); q++) {
          const a = (q / 20) * 6.28;
          lump(
            b,
            ['#c98836', '#b87428', '#d99a48'][q % 3],
            x - 0.002 * Math.sin(a),
            0.0635 + Math.sin(a) * 0.0088,
            0.012 + Math.cos(a) * 0.03,
            [0.0066, 0.0034, 0.005],
            q + j,
            0.35,
          );
        }
      }
      if (k === 4) herb(b, 0, 0.078, 0.02, 1, 9);
    },
  },
  fries: {
    t: 'fries',
    n: 5,
    plate: (b) => {
      bowlGeo(b, 0.07, 0.055, '#e8e4d8', 'cafe');
    },
    draw: (b, k) => {
      for (let i = 0; i < 8; i++) {
        const a = i * 2.2 + k,
          r = 0.012 + H(i + k * 9) * 0.03;
        b.rbox(
          ['#eebf55', '#e6ad3e', '#f3cd70'][i % 3],
          Math.cos(a) * r,
          0.03 + k * 0.0085,
          Math.sin(a) * r,
          0.0085,
          0.0085,
          0.064,
          0.0015,
          a * 1.7,
          0.7 - H(i) * 0.9,
        );
      }
    },
  },
  toast: {
    t: 'kaya toast',
    n: 4,
    plate: (b) => plateGeo(b, 0.095),
    draw: (b, k) => {
      const x = (k % 2 ? 1 : -1) * 0.024,
        z = (k > 1 ? 1 : -1) * 0.026;
      b.rbox('#b9762f', x, 0.008, z, 0.044, 0.009, 0.048, 0.003);
      b.rbox('#6f8f3a', x, 0.0165, z, 0.042, 0.004, 0.046, 0.0018);
      b.rbox('#fbeeb0', x + 0.002, 0.02, z, 0.026, 0.0045, 0.04, 0.0015);
      b.rbox('#b9762f', x, 0.0242, z, 0.044, 0.009, 0.048, 0.003);
      for (let i = 0; i < 4; i++) b.box('#8f5520', x - 0.015 + i * 0.01, 0.033, z, 0.002, 0.0008, 0.04, 0, 0, 0, 0);
    },
  },
  party: {
    t: 'free bee hoon',
    n: 5,
    plate: (b) => plateGeo(b, 0.11, 'none', '#f3efe4'),
    draw: (b, k) => {
      if (k < 2) return noodles(b, '#ecdcae', -0.03 + k * 0.03, 0.01, -0.02, 0.042, 0.026, LOW ? 12 : 34, 0.0012, k * 20);
      if (k < 4) {
        const x = k === 2 ? 0.05 : 0.03,
          z = k === 2 ? 0.015 : 0.056;
        const g = new T.CylinderGeometry(0.001, 0.034, 0.034, 3, 1);
        b.add(g, '#c98a3c', x, 0.022, z, k, 0.2, 0, [1, 0.8, 1]);
        lump(b, '#b97a30', x, 0.014, z, [0.026, 0.007, 0.026], k, 0.2);
        return;
      }
      lump(b, '#5a3320', -0.045, 0.018, 0.048, [0.013, 0.011, 0.03], 1, 0.06, 0.5);
      lump(b, '#f7ecd0', -0.045, 0.013, 0.048, [0.0135, 0.006, 0.03], 1, 0.06, 0.5);
    },
  },
};
/** { mesh, bites: [Mesh], name, soup } ready to become a thing. */
export function dish(kind, o = {}) {
  const q = D[kind],
    p = new Build(),
    M = mats();
  q.plate(p, o);
  const mesh = p.mesh(M.glaze),
    bites = [];
  for (let k = 0; k < q.n; k++) {
    const b = new Build();
    q.draw(b, k, o);
    if (!b.vn && !b.p?.length) continue;
    const m = b.mesh(M.soft);
    m.userData.hull = true;
    m.castShadow = false;
    mesh.add(m);
    bites.push(m);
  }
  return {
    mesh,
    bites,
    name: o.name ?? q.t,
    bowl: !!(q.bowl || kind === 'mala' || kind === 'katsu'),
    halal: q.rim === 'halal' || o.halal,
    size: kind === 'western' ? [0.27, 0.05, 0.27] : null,
  };
}

/** The same dish in one Build, for the ones that only stand there. from = first bite that is still on it. */
export function dishBuild(kind, o = {}, from = 0) {
  const q = D[kind],
    b = new Build();
  q.plate(b, o);
  for (let k = from; k < q.n; k++) q.draw(b, k, o);
  return b;
}

// ---- packs with printed labels. One picture for all of them
const F = 'Archivo, Arial, sans-serif',
  fit = (g, t, x, y, s, c, w, max) => {
    g.fillStyle = c;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    do {
      g.font = `${w} ${s}px ${F}`;
      s *= 0.94;
    } while (g.measureText(t).width > max && s > 7);
    g.fillText(t, x, y);
  };
/** id: [name, second line, ground, ink, shape, price, what it does]. All brands are invented. */
export const GOODS = {
  prawn: ['PRAWNEY', 'prawn crackers', '#e2502e', '#fff3c4', 'bag', 1.8, { energy: 5, sanity: 2 }],
  seaweed: ['SEA SHEET', 'crispy seaweed', '#1f5a46', '#d9f0a0', 'bag', 1.2, { energy: 3, sanity: 2 }],
  fishskin: ['SISIK', 'salted egg fish skin', '#f2c230', '#5a2a12', 'bag', 4.6, { energy: 7, sanity: 4 }],
  gummy: ['GOOEY', 'mango gummies', '#ff9d2e', '#8f1f28', 'bag', 1.9, { energy: 5, sanity: 2 }],
  laksa: ['SLURP', 'cup laksa', '#f0843a', '#fff', 'cup', 1.8, 'noodles'],
  tomyum: ['SLURP', 'tom yum, hot', '#c42a2a', '#ffe08a', 'cup', 1.8, 'noodles'],
  choc: ['TWIGGO', 'choc sticks', '#5a2f22', '#ffd9a0', 'box', 2.4, { energy: 6, sanity: 3 }],
  cream: ['PLAINLY', 'cream crackers', '#2d5fa8', '#fff', 'box', 2.2, { energy: 7 }],
  kopi3: ['KOPI NOW', '3 in 1, 20 sticks', '#7a2f1d', '#ffe9b8', 'box', 5.2, 'kopi'],
  tissue: ['CHOPE', 'tissue, 8 packs', '#e9f1f0', '#1f7a78', 'box', 0.9, 'tissue'],
  malt: ['MILKO', 'malt drink', '#2c7a3f', '#fff', 'tin', 6.5, { energy: 8 }],
  oats: ['OAT THIS', 'quick oats', '#e9dcc3', '#7a4a2a', 'tin', 3.4, { energy: 6 }],
  glue: ['STICKO', 'clear glue', '#ffd84a', '#1c1c1c', 'tube', 2.9, 'glue'],
  blades: ['SNIKT', '10 blades', '#33383b', '#ffb347', 'card', 3.5, 'blades'],
  tape: ['GRIP', 'utility tape', '#2b8c8c', '#fff', 'card', 2.6, 'tape'],
  water: ['PLAIN', 'water', '#9fd0e4', '#134a63', 'bottle', 0.9, { energy: 3 }],
  barley: ['BARLEE', 'barley', '#f3ead0', '#7a5a1a', 'bottle', 1.4, { energy: 5, sanity: 1 }],
  soda: ['FIZZEE', 'orange', '#ef7a1e', '#fff', 'can', 1.3, { energy: 6, sanity: 1 }],
  cola: ['NOCOLA', 'zero anything', '#26282c', '#e84a3c', 'can', 1.3, { energy: 7 }],
  tea: ['GREEN HOUR', 'unsweetened', '#4f8f4a', '#f4f7e0', 'bottle', 1.8, { energy: 5 }],
};
const KEYS = Object.keys(GOODS),
  COLS = 5,
  CW = 200,
  CH = 256;
let sheetT = null,
  packM = null;
const label = (g, k, w, h) => {
  const [a, c, bg, fg, sh] = GOODS[k],
    G = g.createLinearGradient(0, 0, w, 0);
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  const n = KEYS.indexOf(k);
  g.save();
  g.globalAlpha = 0.22;
  g.fillStyle = fg;
  if (n % 3 === 0)
    for (let i = 0; i < 12; i++) {
      g.beginPath();
      g.moveTo(w / 2, h * 0.62);
      g.arc(w / 2, h * 0.62, 210, i * 0.524, i * 0.524 + 0.26);
      g.fill();
    }
  else if (n % 3 === 1)
    for (let i = -4; i < 14; i++) {
      g.save();
      g.translate(i * 26, 0);
      g.transform(1, 0, -0.4, 1, 0, 0);
      g.fillRect(0, h * 0.42, 11, h);
      g.restore();
    }
  else {
    g.beginPath();
    g.ellipse(w / 2, h * 1.02, w * 0.72, h * 0.5, 0, 0, 7);
    g.fill();
  }
  g.restore();
  fit(g, a, w / 2, h * 0.17, 40, fg, 900, w - 18);
  fit(g, c, w / 2, h * 0.32, 19, fg, 700, w - 20);
  const cx = w / 2,
    cy = h * 0.63;
  g.save();
  g.translate(cx, cy);
  if (sh === 'cup') {
    g.fillStyle = '#fff6df';
    g.beginPath();
    g.ellipse(0, 0, 66, 40, 0, 0, 7);
    g.fill();
    g.fillStyle = '#d9722a';
    g.beginPath();
    g.ellipse(0, -2, 58, 33, 0, 0, 7);
    g.fill();
    g.strokeStyle = '#f7e2a0';
    g.lineWidth = 4;
    for (let i = 0; i < 7; i++) {
      g.beginPath();
      g.arc(-34 + i * 11, 0, 18, 0.3, 2.9);
      g.stroke();
    }
    g.fillStyle = '#ef8a5a';
    g.beginPath();
    g.arc(20, -12, 13, 0, 5);
    g.fill();
  } else if (sh === 'bag') {
    for (let i = 0; i < 9; i++) {
      g.save();
      g.rotate(i * 0.7);
      g.translate(26 + (i % 3) * 10, 0);
      g.rotate(i);
      g.fillStyle = ['#ffe9b0', '#f3b45a', '#fff4d6'][i % 3];
      g.beginPath();
      g.ellipse(0, 0, 21, 12, 0, 0, 7);
      g.fill();
      g.strokeStyle = 'rgba(90,40,10,.4)';
      g.lineWidth = 1.5;
      g.stroke();
      g.restore();
    }
  } else if (sh === 'bottle' || sh === 'can') {
    g.fillStyle = fg;
    g.beginPath();
    g.moveTo(0, -44);
    g.bezierCurveTo(44, 6, 34, 42, 0, 42);
    g.bezierCurveTo(-34, 42, -44, 6, 0, -44);
    g.fill();
    g.fillStyle = bg;
    g.beginPath();
    g.ellipse(-9, 12, 7, 15, 0.3, 0, 7);
    g.fill();
  } else if (k === 'glue') {
    g.fillStyle = '#c23a22';
    g.fillRect(-62, -34, 124, 50);
    fit(g, 'STICKS NOW', 0, -8, 26, '#fff', 900, 112);
    fit(g, 'also fingers', 0, 32, 17, fg, 700, 130);
  } else if (k === 'blades') {
    g.fillStyle = '#d4dadc';
    for (let i = 0; i < 6; i++) {
      g.save();
      g.translate(-46 + i * 18, 0);
      g.transform(1, 0, -0.3, 1, 0, 0);
      g.fillRect(0, -34, 13, 68);
      g.restore();
    }
  } else if (k === 'tape') {
    g.strokeStyle = '#e9e2c0';
    g.lineWidth = 24;
    g.beginPath();
    g.arc(0, 4, 32, 0, 7);
    g.stroke();
  } else {
    g.fillStyle = fg;
    g.globalAlpha = 0.92;
    g.beginPath();
    g.ellipse(0, 0, 62, 42, 0, 0, 7);
    g.fill();
    g.globalAlpha = 1;
    g.fillStyle = bg;
    for (let i = 0; i < 5; i++) {
      g.save();
      g.rotate(-0.5);
      g.fillRect(-36 + i * 15, -28 + (i % 2) * 8, 8, 52);
      g.restore();
    }
  }
  g.restore();
  g.fillStyle = '#fff';
  g.fillRect(w - 58, h - 30, 48, 20);
  g.fillStyle = '#111';
  for (let i = 0; i < 15; i++) g.fillRect(w - 55 + i * 2.9, h - 28, (i * 7) % 3 ? 1.2 : 2.1, 16);
  G.addColorStop(0, 'rgba(0,0,0,.16)');
  G.addColorStop(0.12, 'rgba(255,255,255,.16)');
  G.addColorStop(0.24, 'rgba(255,255,255,0)');
  G.addColorStop(0.88, 'rgba(0,0,0,0)');
  G.addColorStop(1, 'rgba(0,0,0,.2)');
  g.fillStyle = G;
  g.fillRect(0, 0, w, h);
};
export const packMat = () => {
  if (packM) return packM;
  const W = COLS * CW,
    HH = Math.ceil(KEYS.length / COLS) * CH,
    c = document.createElement('canvas'),
    q = LOW ? 0.5 : 1;
  c.width = W * q;
  c.height = HH * q;
  const g = c.getContext('2d');
  g.scale(q, q);
  KEYS.forEach((k, i) => {
    g.save();
    g.translate((i % COLS) * CW, Math.floor(i / COLS) * CH);
    g.beginPath();
    g.rect(0, 0, CW, CH);
    g.clip();
    label(g, k, CW, CH);
    g.restore();
  });
  sheetT = new T.CanvasTexture(c);
  sheetT.colorSpace = T.SRGBColorSpace;
  sheetT.anisotropy = 4;
  packM = new T.MeshStandardMaterial({ map: sheetT, vertexColors: true, roughness: 0.38, metalness: 0 });
  return packM;
};
/** Geometry of a pack with its label. Origin in the middle of the underside, front to +z. */
export function packGeo(k) {
  const sh = GOODS[k][4],
    i = KEYS.indexOf(k),
    HH = Math.ceil(KEYS.length / COLS) * CH,
    U = (u) => ((i % COLS) + 0.012 + u * 0.976) / COLS,
    W = (v) => 1 - ((Math.floor(i / COLS) + 0.012 + (1 - v) * 0.976) * CH) / HH,
    P = [],
    N = [],
    T2 = [],
    C = [],
    I = [],
    col = new T.Color(),
    v = V(0, 0, 0);
  const put = (x, y, z, a, b, c, u, w) => {
      P.push(x, y, z);
      N.push(a, b, c);
      T2.push(U(u), W(w));
      C.push(col.r, col.g, col.b);
      return P.length / 3 - 1;
    },
    plain = [0.5, 0.03],
    grid = (nu, nv, f, uv, flip = false) => {
      const o = P.length / 3;
      for (let a = 0; a <= nu; a++)
        for (let b = 0; b <= nv; b++) {
          f(a / nu, b / nv, v);
          const [u, w] = uv(a / nu, b / nv);
          put(v.x, v.y, v.z, 0, 0, 0, u, w);
        }
      for (let a = 0; a < nu; a++)
        for (let b = 0; b < nv; b++) {
          const p = o + a * (nv + 1) + b,
            q = p + nv + 1;
          flip ? I.push(p, q + 1, q, p, p + 1, q + 1) : I.push(p, q, q + 1, p, q + 1, p + 1);
        }
    };
  col.set('#fff');
  const turned = (O, S, lab) => {
      const n = O.length - 1;
      grid(
        S,
        n,
        (u, w, o) => {
          const t = (u - 0.5) * PI * 2,
            [r, y] = O[Math.round(w * n)];
          o.set(Math.sin(t) * r, y, Math.cos(t) * r);
        },
        (u, w) => {
          const [, y] = O[Math.round(w * n)];
          return lab(((((u * 2) % 1) + 1) % 1) * 1, y);
        },
      );
    },
    S = LOW ? 12 : 36,
    wrap = (y0, y1) => (u, y) => (y < y0 || y > y1 ? plain : [Math.abs((u + 0.5) % 1), (y - y0) / (y1 - y0)]);
  // labels go round twice, seam at the back and in front of it hidden by using mirrored halves only on plain parts
  const round = (O, y0, y1) => {
    const n = O.length - 1;
    for (const h of [0, 1])
      grid(
        S / 2,
        n,
        (u, w, o) => {
          const t = h * PI - PI / 2 + u * PI,
            [r, y] = O[Math.round(w * n)];
          o.set(Math.sin(t) * r, y, Math.cos(t) * r);
        },
        (u, w) => {
          const y = O[Math.round(w * n)][1];
          return y < y0 - 1e-6 || y > y1 + 1e-6 ? plain : [u, (y - y0) / (y1 - y0)];
        },
      );
  };
  void turned;
  void wrap;
  if (sh === 'bag') {
    const w = 0.15,
      h = 0.2,
      d = 0.055,
      n = LOW ? 8 : 20;
    for (const s of [1, -1])
      grid(
        n,
        n,
        (u, q, o) => {
          const a = u * 2 - 1,
            b = q * 2 - 1,
            e = Math.max(0, (1 - Math.abs(a) ** 3.4) * (1 - Math.abs(b) ** 5)) ** 0.55,
            c = 1 - 0.05 * (1 - b * b) * Math.abs(a);
          o.set(((a * w) / 2) * c, q * h, s * ((d / 2) * e * (1 + 0.05 * Math.sin(a * 9 + b * 6)) + 0.0012));
          if (Math.abs(b) > 0.93) o.z += 0.0012 * Math.sin(u * n * 1.7);
        },
        (u, q) => (s > 0 ? [u, q] : [1 - u, q]),
        s < 0,
      );
  } else if (sh === 'box' || sh === 'card') {
    const [w, h, d] = sh === 'card' ? [0.095, 0.15, 0.012] : k === 'tissue' ? [0.2, 0.11, 0.09] : [0.11, 0.16, 0.055],
      q = new T.BoxGeometry(w, h, d);
    q.translate(0, h / 2, 0);
    const p = q.attributes.position,
      m = q.attributes.normal,
      uv = q.attributes.uv;
    for (let j = 0; j < p.count; j++) {
      const f = Math.abs(m.getZ(j)) > 0.5;
      put(
        p.getX(j),
        p.getY(j),
        p.getZ(j),
        m.getX(j),
        m.getY(j),
        m.getZ(j),
        f ? uv.getX(j) : Math.abs(m.getX(j)) > 0.5 ? 0.04 + uv.getX(j) * 0.03 : 0.2 + uv.getX(j) * 0.6,
        f ? uv.getY(j) : 0.02 + uv.getY(j) * 0.02,
      );
    }
    for (let j = 0; j < q.index.count; j++) I.push(q.index.getX(j));
  } else if (sh === 'cup') {
    round(
      [
        [0, 0.003],
        [0.034, 0.003],
        [0.035, 0],
        [0.036, 0.002],
        [0.046, 0.098],
        [0.0492, 0.1],
        [0.0492, 0.104],
      ],
      0.002,
      0.098,
    );
    col.set('#f3efe2');
    round(
      [
        [0.0495, 0.104],
        [0.047, 0.1052],
        [0, 0.1052],
      ],
      9,
      9,
    );
  } else if (sh === 'tin') {
    round(
      [
        [0, 0],
        [0.05, 0],
        [0.052, 0.004],
        [0.052, 0.15],
        [0.05, 0.154],
      ],
      0.004,
      0.15,
    );
    col.set('#d5dadb');
    round(
      [
        [0.0515, 0.154],
        [0.0515, 0.168],
        [0.049, 0.17],
        [0, 0.17],
      ],
      9,
      9,
    );
  } else if (sh === 'can') {
    round(
      [
        [0, 0.004],
        [0.022, 0.004],
        [0.026, 0],
        [0.033, 0.012],
        [0.033, 0.104],
        [0.0275, 0.116],
      ],
      0.012,
      0.104,
    );
    col.set('#d3d8da');
    round(
      [
        [0.0275, 0.116],
        [0.0285, 0.119],
        [0.0265, 0.119],
        [0.0255, 0.1155],
        [0, 0.1155],
      ],
      9,
      9,
    );
    put(0, 0, 0, 0, 1, 0, 0.5, 0.5);
  } else if (sh === 'tube') {
    round(
      [
        [0, 0],
        [0.018, 0],
        [0.02, 0.004],
        [0.02, 0.092],
        [0.012, 0.104],
      ],
      0.004,
      0.092,
    );
    col.set('#c23a22');
    round(
      [
        [0.0105, 0.104],
        [0.0105, 0.112],
        [0.0045, 0.124],
        [0.003, 0.144],
        [0, 0.146],
      ],
      9,
      9,
    );
  } else {
    const c = { water: '#d8eef5', barley: '#e8d9a4', tea: '#a9b553' }[k] ?? '#fff';
    round(
      [
        [0.0325, 0.048],
        [0.0325, 0.05],
        [0.0325, 0.12],
        [0.0325, 0.122],
      ],
      0.05,
      0.12,
    );
    col.set(c);
    round(
      [
        [0, 0.006],
        [0.018, 0.006],
        [0.026, 0],
        [0.032, 0.006],
        [0.0318, 0.02],
        [0.03, 0.026],
        [0.0318, 0.032],
        [0.0318, 0.048],
      ],
      9,
      9,
    );
    round(
      [
        [0.0318, 0.122],
        [0.0318, 0.142],
        [0.028, 0.162],
        [0.0155, 0.186],
        [0.013, 0.192],
        [0.013, 0.2],
      ],
      9,
      9,
    );
    col.set(k === 'tea' ? '#2f6b35' : k === 'water' ? '#2b7fb5' : '#c9772a');
    round(
      [
        [0.0152, 0.198],
        [0.0156, 0.214],
        [0.014, 0.217],
        [0, 0.217],
      ],
      9,
      9,
    );
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(T2, 2));
  g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  if (sh !== 'box' && sh !== 'card') g.computeVertexNormals();
  return g;
}
/** Rows of one product. list: [[x, y, z, ry], ...]. */
export const packs = (k, list) => {
  const m = new T.InstancedMesh(packGeo(k), packMat(), list.length),
    M = new T.Matrix4();
  list.forEach(([x, y, z, r = 0], i) => m.setMatrixAt(i, M.makeRotationY(r).setPosition(x, y, z)));
  m.castShadow = !LOW;
  m.receiveShadow = true;
  m.computeBoundingSphere();
  return m;
};
