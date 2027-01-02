// Pioneering: spars, lashings and the designs, as plain numbers in metres. Own frame: x right, y up, z to the front, ground at 0.
// Every joint is two or three round spars that really touch: a rail lies beside its leg by the sum of the two radii, and the rope is laid round the true cut through both.
import * as T from '../../engine/three.module.min.js';
const V = (a) => new T.Vector3(...a),
  P2 = Math.PI * 2,
  clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const ROPE = 0.011;
const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

// ---------------------------------------------------------------- the plan of one structure
class Plan {
  constructor(name, o) {
    Object.assign(this, { name, spars: [], joints: [], ropes: [], cloth: [], ...o });
  }
  sp(a, b, r, st, o = {}) {
    this.spars.push({ a: V(a), b: V(b), r, st, ...o });
    return this.spars.length - 1;
  }
  /** Middle line of spar i at height y. */
  at(i, y) {
    const s = this.spars[i],
      k = (y - s.a.y) / (s.b.y - s.a.y);
    return s.a.clone().lerp(s.b, k);
  }
  dir(i) {
    const s = this.spars[i];
    return s.b.clone().sub(s.a).normalize();
  }
  joint(ids, kind, p, st, o = {}) {
    this.joints.push({ ids, kind, p, st, ...o });
    return this.joints.length - 1;
  }
  /** A spar across legs i and j at heights hi and hj, on the side `out` points to at each end. */
  rail(i, j, hi, hj, si, sj, r, st, o = {}) {
    const p = this.at(i, hi),
      q = this.at(j, hj),
      d = q.clone().sub(p).normalize(),
      n = (k, s) =>
        new T.Vector3()
          .crossVectors(this.dir(k), d)
          .normalize()
          .multiplyScalar(s * (this.spars[k].r + r)),
      a = p.clone().add(n(i, si)),
      b = q.clone().add(n(j, sj)),
      e = b.clone().sub(a).normalize(),
      x = o.ext ?? 0.16,
      y = o.ext2 ?? x,
      id = this.sp(a.clone().addScaledVector(e, -x).toArray(), b.clone().addScaledVector(e, y).toArray(), r, st, o);
    for (const k of [i, j]) this.joint([k, id], o.kind ?? 'square', null, o.lash ?? st);
    return id;
  }
  /** Two spars that cross somewhere: a joint where they are nearest. */
  tie(i, j, kind, st, o) {
    return this.joint([i, j], kind, null, st, o);
  }
  rope(pts, st, o = {}) {
    this.ropes.push({ pts: pts.map(V), st, r: 0.009, ...o });
    return this.ropes.length - 1;
  }
}
/** Nearest points of two middle lines. */
export function near(s, t) {
  const d1 = s.b.clone().sub(s.a),
    d2 = t.b.clone().sub(t.a),
    w = s.a.clone().sub(t.a),
    a = d1.dot(d1),
    b = d1.dot(d2),
    c = d2.dot(d2),
    d = d1.dot(w),
    e = d2.dot(w),
    D = a * c - b * b;
  let u = D < 1e-6 * a * c ? 0.5 : clamp((b * e - c * d) / D, 0, 1),
    v = clamp((b * u + e) / c, 0, 1);
  u = clamp((b * v - d) / a, 0, 1);
  const p = s.a.clone().addScaledVector(d1, u),
    q = t.a.clone().addScaledVector(d2, v);
  return { p, q, d: p.distanceTo(q), u, v };
}

// ---------------------------------------------------------------- rope
const hull = (p) => {
  p = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const X = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]),
    half = (L) => {
      const h = [];
      for (const q of L) {
        while (h.length > 1 && X(h.at(-2), h.at(-1), q) <= 1e-9) h.pop();
        h.push(q);
      }
      h.pop();
      return h;
    };
  return [...half(p), ...half(p.reverse())];
};
/** Closed line around the cuts of the spars with a plane through c (axes e, f). Follows the wood exactly, straight over the gaps. */
function ring(sp, c, e, f, grow, n) {
  const N = new T.Vector3().crossVectors(e, f),
    pts = [];
  for (const s of sp) {
    const d = s.b.clone().sub(s.a).normalize(),
      k = d.dot(N);
    if (Math.abs(k) < 0.12) continue;
    const p = new T.Vector3().crossVectors(d, Math.abs(d.y) < 0.9 ? new T.Vector3(0, 1, 0) : new T.Vector3(1, 0, 0)).normalize(),
      q = new T.Vector3().crossVectors(d, p);
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * P2,
        o = s.a
          .clone()
          .addScaledVector(p, Math.cos(a) * (s.r + grow))
          .addScaledVector(q, Math.sin(a) * (s.r + grow));
      o.addScaledVector(d, c.clone().sub(o).dot(N) / k).sub(c);
      pts.push([o.dot(e), o.dot(f)]);
    }
  }
  const h = hull(pts);
  if (h.length < 3) return [];
  const L = h.map((p, i) => Math.hypot(h[(i + 1) % h.length][0] - p[0], h[(i + 1) % h.length][1] - p[1])),
    tot = L.reduce((a, b) => a + b, 0),
    out = [];
  let i = 0,
    acc = 0;
  for (let k = 0; k < n; k++) {
    const w = (k / n) * tot;
    while (acc + L[i] < w && i < h.length - 1) acc += L[i++];
    const t = L[i] ? (w - acc) / L[i] : 0,
      a = h[i],
      b = h[(i + 1) % h.length];
    out.push(
      c
        .clone()
        .addScaledVector(e, a[0] + (b[0] - a[0]) * t)
        .addScaledVector(f, a[1] + (b[1] - a[1]) * t),
    );
  }
  return out;
}
/** The strands of one lashing: a list of lines. q = 1 tight .. 0 hopeless. low: fewer points. part 0..1: how much of it is wound so far. */
export function strands(plan, j, q = 1, low = false, seed = 1, part = 1) {
  const S = j.ids.map((i) => plan.spars[i]),
    R = rng(seed * 977 + 11),
    loose = clamp(1 - q, 0, 1),
    g = (k = 1) => ROPE * (1 + loose * loose * 3.2 * k * R()),
    n = low ? 8 : 22,
    out = [],
    w = ROPE * (2.02 + loose * 1.6),
    J = { ...near(S[0], S[1]) };
  const c = j.p
      ? V(j.p)
      : J.p
          .clone()
          .add(J.q)
          .multiplyScalar(0.5)
          .addScaledVector(J.q.clone().sub(J.p).normalize(), (S[0].r - S[1].r) / 2),
    d1 = S[0].b.clone().sub(S[0].a).normalize(),
    d2 = S[1].b.clone().sub(S[1].a).normalize(),
    jit = () => (R() - 0.5) * loose * 0.05,
    add = (l) => l.length && out.push(l);
  if (j.kind === 'square' || j.kind === 'diagonal') {
    const z = J.q.clone().sub(J.p).normalize(),
      slant = new T.Vector3().crossVectors(d1, d2).length() < 0.86;
    if (j.kind === 'square' && !slant) {
      const s = Math.max(0.35, new T.Vector3().crossVectors(d1, d2).length()),
        n1 = d2.clone().divideScalar(s),
        n2 = d1.clone().divideScalar(s),
        a1 = c.clone().addScaledVector(z, -S[0].r),
        a2 = c.clone().addScaledVector(z, S[1].r),
        m = low ? 3 : 5;
      for (let k = 0; k < 3; k++) {
        const al = (S[0].r + ROPE) / s + w * k + jit(),
          be = (S[1].r + ROPE) / s + w * (2 - k) * 0.98 + jit(),
          r1 = S[0].r + g(),
          r2 = S[1].r + g(),
          L = [],
          arc = (ax, off, r, nn, zz, sgn) => {
            for (let i = 0; i <= m; i++) {
              const f = (i / m) * Math.PI;
              L.push(
                ax
                  .clone()
                  .add(off)
                  .addScaledVector(nn, Math.cos(f) * r * sgn)
                  .addScaledVector(zz, Math.sin(f) * r),
              );
            }
          };
        arc(a2, d2.clone().multiplyScalar(al), r2, n2, z, 1);
        arc(a1, d1.clone().multiplyScalar(-be), r1, n1, z.clone().negate(), 1);
        arc(a2, d2.clone().multiplyScalar(-al), r2, n2, z, -1);
        arc(a1, d1.clone().multiplyScalar(be), r1, n1, z.clone().negate(), -1);
        add(L);
      }
      for (let k = 0; k < 3; k++) {
        const L = [],
          a = (S[0].r + ROPE * 1.4) / s + w * 0.3,
          b = (S[1].r + ROPE * 1.4) / s + w * 0.3,
          h = (k - 1) * ROPE * 1.9 + jit() * 0.4,
          gr = ROPE * (1.1 + (k % 2) * 0.5) + g() - ROPE;
        for (let i = 0; i < n; i++) {
          const t = (i / n) * P2,
            C = Math.cos(t),
            D = Math.sin(t),
            p = 0.42,
            u = Math.sign(C) * Math.abs(C) ** p,
            v = Math.sign(D) * Math.abs(D) ** p;
          L.push(
            c
              .clone()
              .addScaledVector(d2, u * (a + gr))
              .addScaledVector(d1, v * (b + gr))
              .addScaledVector(z, h),
          );
        }
        add(L);
      }
    } else {
      const D = d1.dot(d2) < 0 ? d2.clone().negate() : d2,
        e1 = d1.clone().add(D).normalize(),
        e2 = new T.Vector3().crossVectors(z, e1).normalize();
      const M = j.kind === 'square' ? 5 : 3;
      for (const [e, f] of M === 5
        ? [[e2, e1]]
        : [
            [e1, e2],
            [e2, e1],
          ])
        for (let k = 0; k < M; k++)
          add(ring(S, c.clone().addScaledVector(f, (k - (M - 1) / 2) * w + jit()), e, z, g() + (e === e2 ? ROPE * 1.8 : 0), n));
      for (let k = 0; k < 2; k++) {
        const L = [],
          h = (k - 0.5) * ROPE * 1.9,
          wa = S[0].r / Math.max(0.4, new T.Vector3().crossVectors(e1, d1).length()) + ROPE * 4,
          wb = S[0].r / Math.max(0.4, new T.Vector3().crossVectors(e2, d1).length()) + ROPE * 4;
        for (let i = 0; i < n; i++) {
          const t = (i / n) * P2,
            C = Math.cos(t),
            D2 = Math.sin(t);
          L.push(
            c
              .clone()
              .addScaledVector(z, h)
              .addScaledVector(e1, Math.sign(C) * Math.abs(C) ** 1.15 * wa)
              .addScaledVector(e2, Math.sign(D2) * Math.abs(D2) ** 1.15 * wb),
          );
        }
        add(L);
      }
    }
  } else {
    const N = (j.n ? V(j.n) : d1.clone()).normalize(),
      e = S[1].a.clone().add(S[1].b).sub(S[0].a).sub(S[0].b);
    e.addScaledVector(N, -e.dot(N));
    if (e.length() < 1e-3) e.set(1, 0, 0).addScaledVector(N, -N.x);
    e.normalize();
    const f = new T.Vector3().crossVectors(N, e).normalize(),
      T0 = j.turns ?? 8;
    for (let k = 0; k < T0; k++) add(ring(S, c.clone().addScaledVector(N, (k - (T0 - 1) / 2) * w + jit() * 0.5), e, f, g(), n));
    if (j.kind === 'shear')
      for (let k = 0; k < 2; k++) {
        const L = [],
          a = (T0 / 2 + 0.4) * w,
          b = S[0].r + S[1].r * 0.1 + ROPE * 2;
        for (let i = 0; i < n; i++) {
          const t = (i / n) * P2,
            C = Math.cos(t),
            D2 = Math.sin(t);
          L.push(
            c
              .clone()
              .addScaledVector(e, (k - 0.5) * ROPE * 1.6)
              .addScaledVector(N, Math.sign(C) * Math.abs(C) ** 0.5 * a)
              .addScaledVector(f, Math.sign(D2) * Math.abs(D2) ** 0.5 * b),
          );
        }
        add(L);
      }
  }
  const all = out.slice(0, Math.max(0, Math.ceil(out.length * part - 1e-6)));
  all.closed = true;
  // the end: a short tail when it is tight, a sad loop when it is not
  if (part >= 1 && all.length) {
    const o = all[0][0].clone(),
      side = new T.Vector3(R() - 0.5, 0, R() - 0.5).normalize(),
      L = loose > 0.45 ? 0.28 + loose * 0.3 : 0.07,
      t = [];
    for (let i = 0; i <= 5; i++) {
      const k = i / 5;
      t.push(
        o
          .clone()
          .addScaledVector(side, 0.02 + Math.sin(k * 2.4) * L * 0.28)
          .add(new T.Vector3(0, -k * L, 0)),
      );
    }
    all.tail = t;
  }
  return all;
}
export function lash(b, plan, j, q, low, seed, part = 1, color = '#d9c391') {
  const L = strands(plan, j, q, low, seed, part),
    sg = low ? -3 : -6;
  L.forEach((p, i) => {
    if (!(low && i % 3 === 1)) b.tube(color, p, low ? ROPE * 1.25 : ROPE, { seg: sg, closed: true, steps: p.length + (low ? 0 : 6) });
  });
  if (L.tail) b.tube(color, L.tail, ROPE * 0.9, { seg: sg, steps: low ? 3 : 8 });
  return b;
}

// ---------------------------------------------------------------- wood
const WOOD = ['#b08a5a', '#a67f50', '#b8935f', '#9a7a54', '#a98a63', '#a2835c'],
  THIN = ['#8a4a2e', '#925234', '#7f442b'];
/** A closed end: the cut face of a round of wood at p, looking along d. */
const M0 = new T.Matrix4(),
  QE = new T.Quaternion(),
  UPY = new T.Vector3(0, 1, 0),
  ONE = new T.Vector3(1, 1, 1);
export function cap(b, c, p, d, r, n) {
  M0.compose(p.clone().addScaledVector(d, 0.0018), QE.setFromUnitVectors(UPY, d.clone().normalize()), ONE);
  return b.drum(c, M0, r, r, 0.0036, n);
}
/** One spar: a trimmed young tree, slightly thinner at the top, pale cut ends, a few knots. */
/** Length by colour, as the troop paints its spar ends: short to long. */
export const LEN = [
    [1.6, 'White', '#ecebe2'],
    [2.6, 'Green', '#3f7d4a'],
    [3.6, 'Red', '#b0392c'],
    [4.85, 'Dark blue', '#22386b'],
    [99, 'Black', '#1b1c1d'],
  ],
  ends = (l) => LEN.find((q) => l <= q[0])[1],
  band = (l) => LEN.find((q) => l <= q[0])[2];
export function spar(b, s, i = 0, low = false) {
  const c = s.c ?? WOOD[i % WOOD.length],
    d = s.b.clone().sub(s.a),
    l = d.length(),
    n = low ? 7 : s.plain ? 14 : 18;
  d.normalize();
  b.surface('timber');
  const B = s.band ? band(l) : null,
    bd = B ? 0.12 : 0;
  if (low || s.plain || s.even) b.bar(c, s.a, s.b, s.r * 1.0, n, s.r * 0.97);
  else {
    const R = rng(i * 37 + 5),
      side = new T.Vector3()
        .crossVectors(d, Math.abs(d.y) < 0.9 ? new T.Vector3(0, 1, 0) : new T.Vector3(1, 0, 0))
        .normalize()
        .applyAxisAngle(d, R() * P2),
      am = Math.min(0.007, l * 0.003),
      M = 5;
    let o = s.a,
      r0 = s.r;
    for (let k = 1; k <= M; k++) {
      const u = k / M,
        e =
          k === M
            ? s.b
            : s.a
                .clone()
                .addScaledVector(d, l * u)
                .addScaledVector(side, am * Math.sin(u * P2 * 0.9) * (1 - u * 0.2)),
        r1 = s.r * (k === M ? 0.97 : 0.955 + R() * 0.06);
      b.bar(c, o, e, r0, n, r1);
      o = e;
      r0 = r1;
    }
  }
  if (B)
    for (const [o, k, r] of [
      [s.a, 1, 1.02],
      [s.b, -1, 0.995],
    ])
      b.bar(B, o, o.clone().addScaledVector(d, k * bd), s.r * r, n);
  for (const [p, k] of [
    [s.a, -1],
    [s.b, 1],
  ])
    cap(b, '#dcc294', p, d.clone().multiplyScalar(k), s.r * 1.02, n);
  if (!low && !s.plain) {
    const R = rng(i * 131 + 7),
      p = new T.Vector3().crossVectors(d, Math.abs(d.y) < 0.9 ? new T.Vector3(0, 1, 0) : new T.Vector3(1, 0, 0)).normalize(),
      q = new T.Vector3().crossVectors(d, p);
    for (let k = 0; k < Math.floor(l * 0.9); k++) {
      const a = R() * P2,
        t = ((k + 0.3 + R() * 0.5) / (l * 0.9)) * l,
        o = s.a
          .clone()
          .addScaledVector(d, t)
          .addScaledVector(p, Math.cos(a) * s.r * 0.9)
          .addScaledVector(q, Math.sin(a) * s.r * 0.9);
      b.ball('#8a673f', o.x, o.y, o.z, s.r * 0.26, 8);
    }
  }
  b.surface();
  return b;
}
const peg = (P, p, st) => {
  const o = V(p),
    d = new T.Vector3(p[0], 0, p[2]).normalize();
  P.pegs ??= [];
  P.pegs.push({ p: o, d, st });
};
const guy = (P, from, to, st, o = {}) => {
  P.rope([from, [to[0], 0.12, to[2]]], st, { guy: true, ...o });
  peg(P, to, st);
};

// ---------------------------------------------------------------- the four big ones
function gateway() {
  const P = new Plan('Camp gateway', { id: 'gateway', size: [7.4, 5.2, 2.2] }),
    r = 0.045,
    q = 0.034,
    H = 4.3,
    X = 2.15,
    w = 0.5;
  const tower = (s, st) => {
    const L = [];
    for (const z of [1, -1])
      for (const x of [-1, 1]) L.push(P.sp([s * X + x * w, -0.08, z * w], [s * X + x * w, H, z * w], r, st, { leg: 1 }));
    const [a, b, c, d] = L; // a b front, c d back
    for (const [i, j, k] of [
      [a, b, 1],
      [c, d, -1],
    ]) {
      const S = P.dir(i).cross(new T.Vector3(1, 0, 0)).z > 0 ? k : -k;
      for (const y of [0.3, 2.1, 3.98]) P.rail(i, j, y, y, S, S, q, st, { ext: 0.12, lash: st });
    }
    for (const [i, j, k] of [
      [a, c, -1],
      [b, d, 1],
    ]) {
      const S = P.dir(i).cross(P.at(j, 1).sub(P.at(i, 1)).normalize()).x * k > 0 ? 1 : -1;
      for (const y of [0.41, 2.21, 3.64]) P.rail(i, j, y, y, S, S, q, st + 0.5, { ext: 0.12, lash: st });
      const u = P.rail(i, j, 0.62, 1.86, S, S, r, st + 0.5, { ext: 0.1, lash: st }),
        v = P.rail(i, j, 1.86, 0.62, -S, S, r, st + 0.5, { ext: 0.1, lash: st });
      P.tie(u, v, 'diagonal', st);
    }
    return L;
  };
  const A = tower(-1, 0),
    B = tower(1, 1),
    top = [];
  for (const [i, j, z] of [
    [A[0], B[1], 1],
    [A[2], B[3], -1],
  ]) {
    const S = P.dir(i).cross(new T.Vector3(1, 0, 0)).z * z > 0 ? 1 : -1,
      lo = P.rail(i, j, 2.98, 2.98, S, S, 0.05, 2, { ext: 0.42, big: 1 }),
      hi = P.rail(i, j, 3.8, 3.8, S, S, 0.05, 2, { ext: 0.42, big: 1 });
    for (const k of [A[z > 0 ? 1 : 3], B[z > 0 ? 0 : 2]]) for (const b of [lo, hi]) P.tie(k, b, 'square', 2);
    top.push(lo, hi);
    // a zigzag in between, on the inner face of the two beams
    const s = P.spars[lo],
      zz = s.a.z - z * (0.05 + q),
      N = 6,
      x0 = -X + w + 0.16,
      x1 = -x0;
    for (let n = 0; n < N; n++) {
      const a = x0 + ((x1 - x0) * n) / N,
        b = x0 + ((x1 - x0) * (n + 1)) / N,
        up = n % 2,
        zo = zz - z * (n % 2) * q * 2,
        y0 = up ? 3.8 : 2.98,
        y1 = up ? 2.98 : 3.8,
        e = 0.14,
        l = Math.hypot(b - a, y1 - y0),
        dx = (b - a) / l,
        dy = (y1 - y0) / l;
      if (n % 2) {
        /* second layer: lies on the first ones at the ends */
      }
      const id = P.sp([a - dx * e, y0 - dy * e, zo], [b + dx * e, y1 + dy * e, zo], q, 2.5);
      if (n % 2 === 0) {
        P.tie(up ? hi : lo, id, 'square', 2);
        P.tie(up ? lo : hi, id, 'square', 2);
      } else (P.tie(id - 1, id, 'diagonal', 2), n < N - 1 && (P.next = id));
      if (P.next === id - 1) {
        P.tie(id - 1, id, 'diagonal', 2);
        P.next = null;
      }
    }
  }
  P.sign = {
    at: [0, 2.32, w + 0.045 + 0.1],
    w: 2.7,
    h: 0.62,
    st: 3,
    text: 'Dunman Scouts',
    ropes: [
      [-1.1, 2.93],
      [1.1, 2.93],
    ],
  };
  for (const x of [-1.1, 1.1])
    P.rope(
      [
        [x, 2.95, w + 0.095],
        [x, 2.6, w + 0.145],
      ],
      3,
      { r: 0.008 },
    );
  for (const s of [-1, 1])
    for (const z of [1, -1]) {
      guy(P, [s * (X + w), 3.6, z * (w + r)], [s * (X + w + 2.1), 0, z * (w + 2.1)], 3);
      P.flags ??= [];
      P.flags.push({ at: [s * (X + w), H, z * w], h: 0.9, st: 3, c: z > 0 ? '#2e7d57' : '#e2a92c' });
    }
  // raking poles outside, a crown of crossed poles above the front, a round board for each patrol
  for (const s of [-1, 1]) {
    for (const z of [1, -1]) {
      const k = 0.45,
        h = 2.6,
        xl = s * (X + w),
        zi = z * (w - r - 0.04),
        f = (y) => [xl + s * (h - y) * k, y, zi],
        i = P.sp(f(-0.07), f(h + 0.17), 0.04, 3, { leg: 1 });
      P.tie(s < 0 ? (z > 0 ? A[0] : A[2]) : z > 0 ? B[1] : B[3], i, 'square', 3);
      (P.discs ??= []).push([f(0.1)[0], zi, 0.1]);
    }
    const rl = P.spars.findIndex(
        (o) => !o.leg && Math.abs(o.a.y - 3.98) < 0.03 && Math.abs(o.b.y - 3.98) < 0.03 && o.a.z > 0.3 && Math.sign(o.a.x + o.b.x) === s,
      ),
      g = P.spars[rl],
      rc = 0.03,
      z0 = (g.a.z + g.b.z) / 2 + g.r + rc,
      c = (e, z1) => {
        const a = [s * X - e * 0.34, 3.98, z0],
          m = [s * X, 4.62, z1],
          v = V(m).sub(V(a)).normalize();
        return P.sp(V(a).addScaledVector(v, -0.075).toArray(), V(a).addScaledVector(v, 1.5).toArray(), rc, 3);
      },
      u = c(1, z0),
      v = c(-1, z0 + rc * 2.02);
    P.tie(rl, u, 'square', 3);
    P.tie(rl, v, 'square', 3);
    P.tie(u, v, 'diagonal', 3);
    const zb = w + r + q * 2 + 0.014;
    (P.boards ??= []).push({ at: [s * X, 1.83, zb], r: 0.23, st: 3 });
    for (const e of [-0.1, 0.1])
      P.rope(
        [
          [s * X + e, 2.14, zb - 0.012],
          [s * X + e, 2.0, zb + 0.014],
        ],
        3,
        { r: 0.007 },
      );
  }
  P.stages = [
    { name: 'Left tower', do: ['spar', 'carry', 'lash', 'haul'], key: [A[0]], kind: 'square', spar: [4.3, 8, 'leg'], raise: 1 },
    { name: 'Right tower', do: ['carry', 'lash', 'haul'], key: [], kind: 'diagonal', raise: 1 },
    { name: 'The long beams', do: ['spar', 'carry', 'haul', 'lash'], key: [], kind: 'square', spar: [5.6, 10, 'long beam'], lift: 1 },
    { name: 'Raking poles, guylines, flags', do: ['guy', 'check'], kind: null },
  ];
  P.solids = [...[-1, 1].flatMap((s) => [[s * X - w, s * X + w, -w, w]])];
  return P;
}

function flagpole() {
  const P = new Plan('Star flagpole', { id: 'flagpole', size: [4.6, 7.9, 4.6] }),
    rp = 0.05,
    r = 0.045,
    H = 1.5,
    ro = rp + r;
  const lo = P.sp([0, -0.08, 0], [0, 4.7, 0], rp, 0, { pole: 1 }),
    hi = P.sp([0, 3.5, rp * 2], [0, 7.7, rp * 2], rp, 0, { pole: 1 });
  for (const y of [3.75, 4.45]) P.joint([lo, hi], 'shear', [0, y, rp], 0, { n: [0, 1, 0], turns: 7 });
  const tilt = 0.66,
    legs = [];
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * P2 + 0.5,
      m = [Math.cos(a), Math.sin(a)],
      t = [-m[1], m[0]],
      f = (y) => [m[0] * ro + t[0] * Math.tan(tilt) * (y - H), y, m[1] * ro + t[1] * Math.tan(tilt) * (y - H)];
    legs.push(P.sp(f(-0.05), f(H + 0.95), r, 1, { leg: 1 }));
  }
  P.joint([lo, ...legs], 'tripod', [0, H, 0], 1, { n: [0, 1, 0], turns: 7 });
  for (const [h, rr] of [[0.42, 0.036]])
    for (let k = 0; k < 3; k++) {
      const i = legs[k],
        j = legs[(k + 1) % 3],
        d = P.at(j, h).sub(P.at(i, h)).normalize(),
        S = P.dir(i).cross(d),
        o = P.at(i, h),
        s = S.x * o.x + S.z * o.z > 0 ? 1 : -1;
      P.rail(i, j, h, h + 0.17, s, s, rr, 2, { ext: 0.15 });
    }
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2 + 0.78,
      s = 4.1;
    guy(P, [Math.cos(a) * rp, 5.7, rp * 2 + Math.sin(a) * rp], [Math.cos(a) * s, 0, Math.sin(a) * s], 3);
  }
  P.hoist = { at: [0, 7.55, rp * 2 + rp + 0.012], low: 1.2, st: 3 };
  P.rope(
    [
      [0.0, 1.0, rp * 3 + 0.012],
      [0, 7.6, rp * 3 + 0.012],
    ],
    3,
    { r: 0.006 },
  );
  P.stages = [
    { name: 'Join the pole', do: ['spar', 'carry', 'lash', 'haul'], kind: 'shear', spar: [4.8, 10, 'pole'], raise: 1 },
    { name: 'The star', do: ['carry', 'lash'], kind: 'tripod' },
    { name: 'Foot ring', do: ['spar', 'carry', 'lash'], kind: 'square', spar: [2.6, 7, 'ledger'] },
    { name: 'Guylines and flag', do: ['guy', 'check'], kind: null },
  ];
  P.solids = [[-0.16, 0.16, -0.16, 0.22]];
  P.discs = legs.map((i) => [P.at(i, 0.1).x, P.at(i, 0.1).z, 0.12]);
  return P;
}

function bridge() {
  const P = new Plan('Monkey bridge', { id: 'bridge', size: [14, 2.5, 2.4] }),
    r = 0.055,
    q = 0.04,
    X = [2.75, 3.85],
    h0 = 1.16,
    tz = 0.84,
    FR = 0.022,
    E = 6.7;
  const end = (s, st) => {
    const F = X.map((x, n) => {
      const L = [-1, 1].map((e) => {
        const o = s * x + e * r,
          k = (y) => [o, y, ((-e * (y - h0)) / 1.1) * tz];
        return P.sp(k(-0.06), k(2.42), r, st + (n ? 0.5 : 0), { leg: 1 });
      });
      P.tie(L[0], L[1], 'diagonal', st);
      const S = P.dir(L[0]).cross(P.at(L[1], 0.3).sub(P.at(L[0], 0.3)).normalize()).x > 0 ? 1 : -1;
      void S;
      return L;
    });
    // ledgers along the bridge, tied under the crossing on the outside of the legs; one spreader across each pair
    for (const e of [0, 1])
      for (const [y, st2] of [[0.3, 0]]) {
        const i = F[0][e],
          j = F[1][e],
          d = P.at(j, y).sub(P.at(i, y)).normalize(),
          c = P.dir(i).cross(d),
          w = Math.sign(P.at(i, y).z),
          S = c.z * w > 0 ? 1 : -1;
        P.rail(i, j, y, y, S, S, q, st + 0.5 + st2, { ext: 0.3, lash: st });
      }
    for (const [n, L] of F.entries()) {
      const y = 0.62,
        p = P.at(L[0], y),
        z = P.at(L[1], y),
        out = n ? s : -s,
        xo = Math.max(p.x * out, z.x * out) * out,
        a = p.x * out > z.x * out ? L[0] : L[1],
        b = a === L[0] ? L[1] : L[0];
      const d = P.at(b, y).sub(P.at(a, y)).normalize(),
        c = P.dir(a).cross(d),
        S = c.x * out > 0 ? 1 : -1,
        id = P.rail(a, b, y, y, S, S, q, st + 0.5, { ext: 0.15, lash: st });
      void xo;
      void id;
    }
    return F;
  };
  const A = end(-1, 0),
    B = end(1, 1),
    top = h0 + r / Math.cos(Math.atan(tz / 1.1)) + FR + 0.025;
  P.foot = { r: FR, x: [-E, -X[1], -X[0], X[0], X[1], E], y: [0.1, top, top, top, top, 0.1], sag: 0.24 };
  void B;
  void A;
  const foot = (x) => {
    const F = P.foot;
    if (Math.abs(x) <= X[0]) return top - F.sag * (1 - (x / X[0]) ** 2);
    if (Math.abs(x) < X[1]) return top;
    return top + ((0.1 - top) * (Math.abs(x) - X[1])) / (E - X[1]);
  };
  P.footY = foot;
  const ln = (f, n) => Array.from({ length: n + 1 }, (_, i) => f(-E + (2 * E * i) / n));
  P.rope(
    ln((x) => [x, foot(x), 0], 48),
    2,
    { r: FR, live: 1 },
  );
  const hy = 2.24,
    hz = ((hy - h0) / 1.1) * tz;
  for (const e of [-1, 1]) {
    const H = (x) => {
      const a = Math.abs(x);
      return a <= X[0]
        ? [x, hy + r - 0.2 * (1 - (x / X[0]) ** 2), e * (hz + 0.02)]
        : a < X[1]
          ? [x, hy + r, e * (hz + 0.02)]
          : [x, hy + r + ((0.12 - hy - r) * (a - X[1])) / (E - X[1]), e * (hz + 0.02 + ((a - X[1]) / (E - X[1])) * 0.5)];
    };
    (P.hand ??= {})[e] = H;
    P.rope(ln(H, 48), 3, { r: 0.016, live: 1 });
    for (let x = -2.4; x <= 2.41; x += 0.6) {
      const a = H(x);
      P.rope([a, [x + 0.02, foot(x) - 0.004, e * 0.012]], 3, { r: 0.008, live: 1, wrap: 1 });
    }
    for (const s of [-1, 1]) for (const x of X) P.tieR = [...(P.tieR ?? []), [s * x, hy, e * hz, 3]];
  }
  for (const s of [-1, 1]) for (const z of [-0.62, 0, 0.62]) peg(P, [s * E, 0, z], z ? 3 : 2);
  P.stages = [
    { name: 'West crosses', do: ['spar', 'carry', 'lash', 'haul'], kind: 'diagonal', spar: [2.7, 11, 'leg'], raise: 1 },
    { name: 'East crosses', do: ['carry', 'lash', 'haul'], kind: 'square', raise: 1 },
    { name: 'Foot rope', do: ['guy'], kind: null },
    { name: 'Hand ropes and ties', do: ['guy', 'check'] },
  ];
  P.discs = [A, B].flatMap((F) => F.flatMap((L) => L.map((i) => [P.at(i, 0.2).x, P.at(i, 0.2).z, 0.1])));
  return P;
}

function tower() {
  const P = new Plan('Lookout tower', { id: 'tower', size: [3.6, 6.2, 4.4] }),
    r = 0.06,
    q = 0.045,
    H = 5.15,
    B = 1.32,
    K = 0.95,
    f = (y) => B + ((K - B) * y) / H,
    PY = 2.85,
    L = [];
  const leg = (x, z, st) => P.sp([x * f(-0.08), -0.08, z * f(-0.08)], [x * f(4.99), 4.99, z * f(4.99)], r, st, { leg: 1 });
  const c = leg(-1, 1, 0),
    d = leg(-1, -1, 0),
    a = leg(1, 1, 1),
    b = leg(1, -1, 1);
  L.push(a, b, c, d);
  const side = (i, j, out) => {
      const w = P.dir(i).cross(P.at(j, 1).sub(P.at(i, 1)).normalize());
      return w.dot(V(out)) > 0 ? 1 : -1;
    },
    sr = {};
  for (const [i, j, x, st] of [
    [c, d, -1, 0],
    [a, b, 1, 1],
  ]) {
    const S = side(i, j, [x, 0, 0]);
    for (const y of [0.42, PY, 3.86, 4.9]) sr[x + ':' + y] = P.rail(i, j, y, y, S, S, y === PY ? 0.055 : q, st, { ext: 0.2 });
    const u = P.rail(i, j, 0.8, 2.5, S, S, r, 3, { ext: 0.13 }),
      v = P.rail(i, j, 2.5, 0.8, -S, S, r, 3, { ext: 0.13 });
    P.tie(u, v, 'diagonal', 3);
  }
  for (const [i, j, z] of [
    [c, a, 1],
    [d, b, -1],
  ]) {
    const S = side(i, j, [0, 0, z]);
    for (const y of z > 0 ? [PY - 0.115, 4.79] : [0.54, PY - 0.115, 3.75, 4.79])
      sr['z' + z + ':' + y.toFixed(2)] = P.rail(i, j, y, y, S, S, q, y > 3 ? (y > 4 ? 2 : 5) : 2, { ext: 0.2 });
    if (z < 0) {
      const u = P.rail(i, j, 1.08, 2.1, S, S, r, 3, { ext: 0.13 }),
        v = P.rail(i, j, 2.1, 1.08, -S, S, r, 3, { ext: 0.13 });
      P.tie(u, v, 'diagonal', 3);
    }
  }
  // the deck: spars side by side across the two side ledgers
  const e = P.spars[sr['1:' + PY]],
    ex = (e.a.x + e.b.x) / 2,
    dr = 0.042,
    y = (e.a.y + e.b.y) / 2 + e.r + dr,
    zf = f(PY) - r - dr - 0.02,
    n = Math.floor((2 * zf) / (dr * 2 + 0.004));
  P.deck = { y: y + dr, x: ex + 0.13, z: zf };
  for (let i = 0; i <= n; i++) {
    const z = -zf + (2 * zf * i) / n,
      id = P.sp([-ex - 0.13, y, z], [ex + 0.13, y, z], dr, 4, { plain: 1 });
    if (i % 3 === 0 || i === n) for (const x of [-1, 1]) P.tie(sr[x + ':' + PY], id, 'square', 4);
  }
  // the ladder leans on the front ledger under the deck
  {
    const g = P.spars[sr['z1:' + (PY - 0.115).toFixed(2)]],
      yl = (g.a.y + g.b.y) / 2,
      zl = (g.a.z + g.b.z) / 2,
      t = 0.29,
      R = 0.036,
      oz = Math.cos(t) * (g.r + R),
      oy = Math.sin(t) * (g.r + R),
      at = (y) => zl + oz + (yl + oy - y) * Math.tan(t),
      up = PY + 0.95,
      rl = [-1, 1].map((s) => P.sp([s * 0.24, -0.05, at(-0.05)], [s * 0.24, up, at(up)], R, 5, { ladder: 1 }));
    for (const i of rl) P.tie(sr['z1:' + (PY - 0.115).toFixed(2)], i, 'square', 5);
    P.rungs = [];
    for (let y = 0.34; y < PY + 0.35; y += 0.31) {
      if (Math.abs(y - yl) < 0.09) continue;
      const o = R + 0.024,
        z = at(y) + Math.cos(t) * o,
        id = P.sp([-0.36, y + Math.sin(t) * o, z], [0.36, y + Math.sin(t) * o, z], 0.024, 5, { plain: 1 });
      P.rungs.push([y + Math.sin(t) * o, z]);
      for (const k of rl) P.tie(k, id, 'square', 5);
    }
    P.ladder = { t, z0: at(0), at };
  }
  // roof: two crosses on the top ledgers, a ridge in their forks, the cloth over it
  {
    const g = P.spars[sr['z1:4.79']],
      yg = (g.a.y + g.b.y) / 2,
      zg = Math.abs((g.a.z + g.b.z) / 2),
      rr = 0.036,
      al = 0.62,
      sx = [-1, 1],
      cz = -0.1;
    const RF = [];
    for (const s of sx)
      for (const e of [1, -1]) {
        const nz = Math.sin(al),
          ny = Math.cos(al),
          x = s * 0.82 + e * rr,
          py = yg + ny * (g.r + rr),
          pz = e * (zg + nz * (g.r + rr)),
          dz = -e * Math.cos(al),
          dy = Math.sin(al),
          i = P.sp(
            [x, py - dy * 0.42, pz - dz * 0.42],
            [x, py + dy * ((pz * e) / Math.cos(al) + 0.07), pz + dz * ((pz * e) / Math.cos(al) + 0.07)],
            rr,
            5,
            {},
          );
        RF.push(i);
        P.tie(sr['z' + e + ':4.79'], i, 'square', 5);
        if (e < 0) {
          P.tie(RF.at(-2), i, 'diagonal', 5);
          P.apex = yg + ny * (g.r + rr) + (dy * (zg + nz * (g.r + rr))) / Math.cos(al);
        }
      }
    void cz;
    const ry = P.apex + rr / Math.cos(al) + (0.034 / Math.cos(al)) * 1 + 0.0;
    const rd = P.sp([-1.25, ry, 0], [1.25, ry, 0], 0.034, 5, {});
    for (const i of RF) if (i % 2 === RF[0] % 2) P.tie(rd, i, 'square', 5);
    const ez = zg + 0.42,
      ey = P.apex - ez * Math.tan(al) + (rr + 0.03) / Math.cos(al);
    P.cloth.push({ ridge: ry + 0.034 + 0.008, x: 1.3, z: ez, y: ey, st: 5, c: '#5c7a4a', al });
  }
  P.discs = L.map((i) => [P.at(i, 0.1).x, P.at(i, 0.1).z, 0.12]);
  P.flags = [{ at: [1.2, P.apex + 0.1, 0], h: 1.35, st: 5, c: '#c8452f' }];
  P.stages = [
    { name: 'Left side', do: ['spar', 'carry', 'lash', 'haul'], kind: 'square', spar: [5.2, 12, 'tower leg'], raise: 1 },
    { name: 'Right side', do: ['carry', 'haul'], kind: 'square', raise: 1 },
    { name: 'Join the sides', do: ['spar', 'lash'], kind: 'square', spar: [2.9, 9, 'ledger'] },
    { name: 'Cross braces', do: ['carry', 'lash'], kind: 'diagonal' },
    { name: 'The deck', do: ['carry', 'haul'], kind: 'square', hoist: 1 },
    { name: 'Ladder, rail and roof', do: ['lash', 'check'], kind: 'square' },
  ];
  return P;
}

// ---------------------------------------------------------------- what the small groups build
function stand() {
  const P = new Plan('Wash stand', { id: 'stand', small: 1, gad: 1, size: [1.7, 1.6, 1.7] }),
    r = 0.034,
    H = 0.98,
    tilt = 0.5,
    ro = 0.075,
    legs = [];
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * P2 + 0.3,
      m = [Math.cos(a), Math.sin(a)],
      t = [-m[1], m[0]],
      f = (y) => [m[0] * ro + t[0] * Math.tan(tilt) * (y - H), y, m[1] * ro + t[1] * Math.tan(tilt) * (y - H)];
    legs.push(P.sp(f(-0.03), f(H + 0.44), r, 0, { leg: 1 }));
  }
  let lo = 0.036,
    hi = 0.09;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    legs.forEach((id, k) => {
      const a = (k / 3) * P2 + 0.3,
        m = [Math.cos(a), Math.sin(a)],
        t = [-m[1], m[0]],
        f = (y) => new T.Vector3(m[0] * mid + t[0] * Math.tan(tilt) * (y - H), y, m[1] * mid + t[1] * Math.tan(tilt) * (y - H));
      P.spars[id].a.copy(f(-0.03));
      P.spars[id].b.copy(f(H + 0.44));
    });
    near(P.spars[0], P.spars[1]).d > 2 * r ? (hi = mid) : (lo = mid);
  }
  P.joint(legs, 'tripod', [0, H, 0], 0, { n: [0, 1, 0], turns: 6 });
  for (let k = 0; k < 3; k++) {
    const i = legs[k],
      j = legs[(k + 1) % 3],
      h = 0.32,
      d = P.at(j, h).sub(P.at(i, h)).normalize(),
      S = P.dir(i).cross(d),
      o = P.at(i, h),
      s = S.x * o.x + S.z * o.z > 0 ? 1 : -1;
    P.rail(i, j, h, h + 0.125, s, s, 0.026, 1, { ext: 0.12 });
  }
  P.basin = { y: H + 0.3 };
  return P;
}
function shelter() {
  const P = new Plan('Kitchen shelter', { id: 'shelter', small: 1, size: [4.3, 2.3, 3.4] }),
    r = 0.036,
    rr = 0.04,
    Y = 1.92,
    k = 1.02 / Y,
    al = Math.atan(1 / k),
    X = 1.55,
    L = {};
  for (const s of [-1, 1])
    for (const e of [1, -1]) {
      const f = (y) => [s * X + e * r, y, e * (Y - y) * k];
      L[s + ':' + e] = P.sp(f(-0.06), f(Y + 0.28), r, 0, { leg: 1 });
    }
  for (const s of [-1, 1]) P.tie(L[s + ':1'], L[s + ':-1'], 'diagonal', 0);
  const ry = Y + (r + rr) / Math.cos(al),
    rd = P.sp([-2.1, ry, 0], [2.1, ry, 0], rr, 1);
  for (const s of [-1, 1]) for (const e of [1, -1]) P.tie(L[s + ':' + e], rd, 'square', 1);
  for (const e of [1, -1]) {
    const i = L['-1:' + e],
      j = L['1:' + e],
      S = P.dir(i).cross(new T.Vector3(1, 0, 0)).z * e > 0 ? 1 : -1;
    P.rail(i, j, 0.5, 0.5, S, S, 0.034, 1, { ext: 0.16 });
  }
  const cz = 1.45,
    cy = ry - 0.92,
    cx = 1.4;
  P.cloth.push({ ridge: ry + rr * 1.2 + 0.008, x: cx, z: cz, y: cy, st: 1, c: '#6f8390', flat: 1 });
  for (const e of [1, -1])
    for (let n = 0; n < 4; n++) {
      const x = -cx + (2 * cx * n) / 3;
      P.rope(
        [
          [x, cy + 0.01, e * (cz - 0.02)],
          [x * 1.12, 0.12, e * (cz + 0.75)],
        ],
        1,
        { r: 0.007 },
      );
      peg(P, [x * 1.12, 0, e * (cz + 0.75)], 1);
    }
  return P;
}
function trestle(P, x, st, H, w, r) {
  const q = 0.028,
    L = [-1, 1].map((s) => P.sp([x, -0.04, s * w], [x, H, s * w * 0.82], r, st, { leg: 1 })),
    S = P.dir(L[0]).cross(new T.Vector3(0, 0, 1)).x * Math.sign(x) > 0 ? 1 : -1;
  const lo = P.rail(L[0], L[1], 0.24, 0.24, S, S, q, st, { ext: 0.12 }),
    hi = P.rail(L[0], L[1], H - 0.16, H - 0.16, S, S, q + 0.006, st, { ext: 0.14 }),
    u = P.rail(L[0], L[1], 0.4, H - 0.3, S, S, r, st, { ext: 0.08 }),
    v = P.rail(L[0], L[1], H - 0.3, 0.4, -S, S, r, st, { ext: 0.08 });
  P.tie(u, v, 'diagonal', st);
  return { L, lo, hi };
}
function table() {
  const P = new Plan('Camp table', { id: 'table', small: 1, gad: 1, size: [2.4, 1, 1.4] }),
    A = trestle(P, -0.8, 0, 0.98, 0.5, 0.034),
    B = trestle(P, 0.8, 0, 0.98, 0.5, 0.034),
    g = P.spars[A.hi],
    y = (g.a.y + g.b.y) / 2 + g.r + 0.027;
  for (let i = 0; i < 13; i++) {
    const z = -0.345 + i * 0.0575,
      id = P.sp([-1.12, y, z], [1.12, y, z], 0.027, 1, { plain: 1 });
    if (i % 3 === 0) for (const t of [A.hi, B.hi]) P.tie(t, id, 'square', 1);
  }
  return P;
}
function rack() {
  const P = new Plan('Pack rack', { id: 'rack', small: 1, gad: 1, size: [2.8, 1.7, 1.2] }),
    A = trestle(P, -0.95, 0, 1.55, 0.42, 0.036),
    B = trestle(P, 0.95, 0, 1.55, 0.42, 0.036);
  for (const [h, st] of [
    [A.hi, 1],
    [A.lo, 1],
  ])
    for (const z of h === A.hi ? [-0.2, 0, 0.2] : [-0.24, -0.08, 0.08, 0.24]) {
      const g = P.spars[h],
        y = (g.a.y + g.b.y) / 2 + g.r + 0.027,
        id = P.sp([-1.3, y, z], [1.3, y, z], 0.027, st, {});
      P.tie(h, id, 'square', st);
      P.tie(h === A.hi ? B.hi : B.lo, id, 'square', st);
    }
  P.packs = 1;
  return P;
}

export const BIG = { gateway, flagpole, bridge, tower },
  SMALL = { shelter, stand, table, rack },
  ORDER = ['gateway', 'flagpole', 'bridge', 'tower'];
const made = {};
export const plan = (id) => (made[id] ??= (BIG[id] ?? SMALL[id])());
/** Numbers for the workshop: every joint must touch, no two spars may share wood. */
export function audit(P) {
  const bad = [],
    tied = new Set();
  for (const j of P.joints)
    for (let a = 0; a < j.ids.length; a++)
      for (let b = a + 1; b < j.ids.length; b++) {
        const s = P.spars[j.ids[a]],
          t = P.spars[j.ids[b]];
        tied.add(j.ids[a] + ',' + j.ids[b]);
        const n = near(s, t),
          g = n.d - s.r - t.r;
        if (Math.abs(g) > (j.kind === 'tripod' ? 0.09 : 0.008)) bad.push(['joint', j.kind, j.ids, +g.toFixed(3), j.st]);
      }
  P.spars.forEach((s, i) =>
    P.spars.forEach((t, k) => {
      if (k <= i) return;
      const n = near(s, t),
        g = n.d - s.r - t.r;
      if (g < -0.004) bad.push(['clash', [i, k], +g.toFixed(3), n.p.toArray().map((v) => +v.toFixed(2)), [s.st, t.st]]);
    }),
  );
  return bad;
}
// ---------------------------------------------------------------- into shapes
/** Everything of stage st (steps in half stages count to the whole one). o: q(joint index) -> 0..1, wood, rope: which part to make. */
export function make(b, P, st, o = {}) {
  const low = o.low,
    on = (x) => Math.floor(x + 1e-6) === st;
  if (o.wood !== false) {
    if (o.spars !== false)
      P.spars.forEach((s, i) => {
        if (!on(s.st)) return;
        const pc = o.paint?.(i);
        spar(b, { ...s, c: pc || (P.gad ? THIN[i % 3] : s.c), band: !P.gad }, i, low);
        o.we?.push(b.in);
      });
    for (const g of P.pegs ?? [])
      if (on(g.st)) {
        const a = g.p.clone().addScaledVector(g.d, -0.1),
          t = g.p.clone().addScaledVector(g.d, 0.1);
        a.y = -0.12;
        t.y = 0.3;
        /* leans away from the pull */ b.surface('timber').bar('#8c6a43', a, t, 0.024, low ? 7 : 14, 0.03);
        cap(b, '#c9a878', t, t.clone().sub(a).normalize(), 0.03, low ? 7 : 14);
        b.surface();
      }
  }
  if (o.rope !== false) {
    b.surface('fabric');
    if (o.joints !== false)
      P.joints.forEach((j, i) => {
        if (!on(j.st) || i === o.not) return;
        if (!(low && j.kind === 'square' && P.spars[j.ids[1]].plain && i % 2))
          lash(b, P, j, o.q?.(i) ?? 1, low, i + 3, 1, P.gad ? '#ece7da' : undefined);
        o.je?.push(b.in);
      });
    if (o.lines !== false) {
      for (const r of P.ropes)
        if (on(r.st) && !(r.live && o.live === false)) {
          b.tube('#d2bd8c', r.pts, r.r, { seg: low ? -4 : -7, steps: r.pts.length > 2 ? (low ? 24 : 72) : 1 });
          if (r.guy) {
            const [a, z] = [r.pts[0], r.pts.at(-1)],
              d = z.clone().sub(a).normalize(),
              p = z.clone().addScaledVector(d, -0.55);
            b.tube('#c9b17c', [p, p.clone().addScaledVector(d, 0.2)], r.r * 2.3, { seg: low ? 5 : 9 });
          }
        }
      for (const t of P.tieR ?? [])
        if (t[3] === st)
          for (let k = 0; k < 3; k++)
            b.add(
              new T.TorusGeometry(0.07, ROPE, low ? 3 : 6, low ? 9 : 18),
              '#d9c391',
              t[0] - 0.03 + k * 0.024,
              t[1] - 0.01,
              t[2] + 0.01,
              Math.PI / 2,
              0.62 * Math.sign(t[2]),
            );
    }
    b.surface();
  }
  return b;
}
/** Cloth of a stage: flags, roof. */
export function cloths(b, P, st, low) {
  for (const f of P.flags ?? [])
    if (f.st === st) {
      b.bar('#a8a08f', f.at, [f.at[0], f.at[1] + f.h, f.at[2]], 0.012, low ? 6 : 12);
      const y = f.at[1] + f.h - 0.42,
        w = 0.62;
      b.sheet(
        f.c,
        new T.Matrix4(),
        low ? 6 : 18,
        low ? 3 : 8,
        (u, v, o) => o.set(f.at[0] + u * w, y + v * 0.4 - u * u * 0.05, f.at[2] + Math.sin(u * 6.5 + f.at[0]) * 0.05 * u),
        { both: true },
      );
    }
  for (const c of P.cloth)
    if (c.st === st) {
      const half = (s) =>
        b.sheet(
          c.c,
          new T.Matrix4(),
          low ? 10 : 28,
          low ? 5 : 14,
          (u, v, o) => {
            const z = v * c.z;
            o.set(
              (u - 0.5) * 2 * c.x,
              c.ridge +
                (c.y - c.ridge) * v -
                Math.sin(v * Math.PI) *
                  (c.flat ? 0.03 : 0.05) *
                  Math.min(1, Math.max(0, Math.abs(Math.abs(u - 0.5) * 2 - 0.63) - 0.06) * 3) +
                Math.sin(u * 22) * 0.006 * v,
              s * z,
            );
          },
          { both: true },
        );
      half(1);
      half(-1);
    }
  return b;
}
