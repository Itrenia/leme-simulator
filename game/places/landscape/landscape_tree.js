// Real branching for the trees one stands under: trunk with a flare, limbs that fork, twigs, and leaves only where twigs end. Used by landscape_veg.js on desktops.
import * as T from '../../engine/three.module.min.js';
import { V, clamp } from '../../engine/kit.js';
let sd = 31337;
const rnd = () => (sd = (sd * 48271) % 2147483647) / 2147483647,
  R = (a, b) => a + rnd() * (b - a);
/** Smooth tube through points with a radius at each. G = the shape collector of landscape_veg.js, uv = its cell 7. */
function limb(G, pts, rad, seg, col, uvOf, knot = 0) {
  const C = new T.Color(col),
    c = new T.Color();
  let x = null,
    prev = null;
  const k0 = G.p.length / 3;
  let len = 0;
  pts.forEach((p, i) => {
    const d = (pts[i + 1] ?? p)
      .clone()
      .sub(pts[i - 1] ?? p)
      .normalize();
    if (!x) x = (Math.abs(d.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0)).cross(d).normalize();
    else x.addScaledVector(d, -x.dot(d)).normalize();
    const y = d.clone().cross(x);
    if (prev) len += p.distanceTo(prev);
    prev = p;
    for (let j = 0; j <= seg; j++) {
      const a = (j / seg) * 6.2832,
        n = x.clone().multiplyScalar(Math.cos(a)).addScaledVector(y, Math.sin(a)),
        bump = 1 + knot * (0.55 * Math.sin(a * 3 + i * 0.7) + 0.45 * Math.sin(a * 5 - i * 1.3 + 2));
      c.copy(C).multiplyScalar(0.86 + 0.16 * Math.sin(a * 7 + i * 0.6) * (knot ? 1 : 0.4) + 0.06 * n.y);
      G.v(p.clone().addScaledVector(n, rad[i] * bump), n, uvOf(7, (j / seg) * 0.96 + 0.02, 0.5 + 0.46 * Math.sin(len * 1.7)), c);
    }
    if (i)
      for (let j = 0; j < seg; j++) {
        const a = k0 + (i - 1) * (seg + 1) + j,
          b = a + seg + 1;
        G.i.push(a, a + 1, b, b, a + 1, b + 1);
      }
  });
}
/** Grows from p along d. o: { fork, spread, rise (pull upwards per step), flat (levels out with depth), shrink, twist } */
function grow(G, p, d, len, r, depth, o, ends, uvOf) {
  const n = depth > 1 ? 4 : 3,
    pts = [p.clone()],
    rad = [r],
    q = d.clone();
  const cur = p.clone();
  for (let i = 1; i <= n; i++) {
    q.add(V(R(-0.16, 0.16) * o.twist, (depth > 0 ? o.rise : o.tip) * (1 / n), R(-0.16, 0.16) * o.twist)).normalize();
    cur.addScaledVector(q, len / n);
    pts.push(cur.clone());
    rad.push(r * (1 - ((1 - o.taper) * i) / n));
  }
  limb(G, pts, rad, depth > 2 ? 12 : depth > 1 ? 9 : depth > 0 ? 6 : 4, o.bark, uvOf, depth > 1 ? 0.04 : 0);
  if (depth <= 0) {
    ends.push({ p: cur, d: q.clone() });
    return;
  }
  const k = o.fork[Math.min(depth, o.fork.length) - 1],
    a0 = R(0, 6.28),
    side = V(1, 0, 0).cross(q).lengthSq() > 0.05 ? V(1, 0, 0).cross(q).normalize() : V(0, 0, 1),
    up = q.clone().cross(side);
  for (let i = 0; i < k; i++) {
    const a = a0 + (i / k) * 6.283 + R(-0.35, 0.35),
      s = o.spread * R(0.75, 1.2),
      e = q
        .clone()
        .multiplyScalar(Math.cos(s))
        .addScaledVector(side, Math.cos(a) * Math.sin(s))
        .addScaledVector(up, Math.sin(a) * Math.sin(s));
    if (o.flat) e.y *= 1 - o.flat;
    if (e.y < o.minY) e.y = o.minY;
    grow(G, cur, e.normalize(), len * o.shrink * R(0.82, 1.15), rad.at(-1) * o.thin, depth - 1, o, ends, uvOf);
  }
  if (depth === 1 && o.mid) {
    const m = pts[Math.ceil(n / 2)];
    ends.push({ p: m, d: q.clone() });
  }
}
/** Leaf cards round every twig end: they lie loose, brighter on top, darker inside. */
function leaves(G, ends, n, size, cells, tint, o = {}) {
  const mid = ends.reduce((s, q) => s.add(q.p), V(0, 0, 0)).divideScalar(ends.length),
    top = Math.max(...ends.map((q) => q.p.y)),
    low = Math.min(...ends.map((q) => q.p.y)),
    base = new T.Color(tint),
    r = o.r ?? 0.7,
    f = o.f ?? 0.5;
  for (const q of ends)
    for (let i = 0; i < n; i++) {
      const e = V(R(-1, 1), R(-1, 1), R(-1, 1))
          .normalize()
          .multiply(V(r, r * f, r))
          .multiplyScalar(R(0.25, 1)),
        at = q.p.clone().add(e).addScaledVector(q.d, 0.15),
        nr = at
          .clone()
          .sub(mid)
          .setY((at.y - mid.y) * 1.4 + 1.1)
          .normalize()
          .lerp(
            e
              .clone()
              .setY(e.y + r * 0.7)
              .normalize(),
            0.45,
          )
          .normalize(),
        a = V(R(-1, 1), R(-0.35, 0.35), R(-1, 1)).normalize(),
        b = V(0, 1, 0).lerp(e.clone().normalize(), 0.55).cross(a).normalize();
      if (o.lay) b.y *= 1 - o.lay;
      b.normalize();
      const h = clamp((at.y - low) / Math.max(0.5, top - low), 0, 1),
        s = size * R(0.7, 1.25),
        k = (0.52 + 0.5 * h) * R(0.84, 1.14) * (0.84 + 0.2 * clamp(e.y / (r * f), -1, 1)),
        c = base.clone().multiplyScalar(k);
      c.r *= R(0.94, 1.1);
      G.card(at, a.multiplyScalar(s), b.multiplyScalar(s), cells[i % cells.length], c, nr);
    }
}
const trunk = (G, h, r0, r1, bend, seg, bark, uvOf, flare = 1.7) => {
  const n = 9,
    pts = [],
    rad = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    pts.push(V(Math.sin(t * 2.2) * bend, -0.12 + t * (h + 0.12), Math.sin(t * 1.6 + 1) * bend * 0.6 - Math.sin(1) * bend * 0.6));
    rad.push((r0 + (r1 - r0) * t) * (1 + (flare - 1) * Math.exp(-t * 11)));
  }
  limb(G, pts, rad, seg, bark, uvOf, 0.07);
  return pts.at(-1);
};
export const TREES = {
  /** An umbrella: a few heavy limbs that rise and then spread flat. */
  rain(G, uvOf) {
    const bark = '#6b5b4b',
      top = trunk(G, 2.9, 0.43, 0.34, 0.12, 26, bark, uvOf, 1.8),
      ends = [],
      k = 6;
    for (let i = 0; i < k; i++) {
      const a = (i / k) * 6.283 + R(-0.2, 0.2),
        t = R(0.72, 0.98),
        d = V(Math.cos(a) * Math.sin(t), Math.cos(t), Math.sin(a) * Math.sin(t));
      grow(
        G,
        top.clone().add(V(Math.cos(a) * 0.12, R(-0.35, 0.05), Math.sin(a) * 0.12)),
        d,
        R(2.7, 3.3),
        R(0.17, 0.21),
        3,
        {
          bark,
          fork: [3, 3, 2],
          spread: 0.5,
          rise: 0.12,
          tip: 0.35,
          flat: 0.32,
          minY: 0.12,
          shrink: 0.63,
          thin: 0.68,
          taper: 0.7,
          twist: 1,
          mid: true,
        },
        ends,
        uvOf,
      );
    }
    leaves(G, ends, 9, 0.36, [4, 4, 0], '#a2b964', { r: 0.85, f: 0.34, lay: 0.45 });
  },
  round(G, uvOf) {
    const bark = '#7b6a58',
      top = trunk(G, 3.3, 0.23, 0.16, 0.09, 20, bark, uvOf, 1.6),
      ends = [];
    for (let i = 0; i < 5; i++) {
      const a = i * 1.2566 + R(-0.25, 0.25),
        t = i === 4 ? 0.14 : R(0.5, 0.85);
      grow(
        G,
        top.clone().add(V(0, R(-0.5, 0), 0)),
        V(Math.cos(a) * Math.sin(t), Math.cos(t), Math.sin(a) * Math.sin(t)),
        R(1.5, 1.9),
        R(0.08, 0.105),
        3,
        {
          bark,
          fork: [2, 3, 3],
          spread: 0.6,
          rise: 0.22,
          tip: 0.3,
          flat: 0,
          minY: 0,
          shrink: 0.68,
          thin: 0.66,
          taper: 0.7,
          twist: 1.2,
          mid: true,
        },
        ends,
        uvOf,
      );
    }
    leaves(G, ends, 7, 0.3, [0, 0, 4], '#93ad58', { r: 0.62, f: 0.8 });
  },
  /** Pagoda tree: whorls of thin level branches. */
  tier(G, uvOf) {
    const bark = '#8a7a69',
      n = 10,
      pts = [],
      rad = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      pts.push(V(Math.sin(t * 3) * 0.05, -0.1 + t * 7.5, Math.cos(t * 2.4) * 0.04));
      rad.push((0.13 - 0.105 * t) * (1 + 0.6 * Math.exp(-t * 14)));
    }
    limb(G, pts, rad, 16, bark, uvOf, 0.04);
    const ends = [];
    for (const [y, r] of [
      [2.5, 2.35],
      [3.7, 2.2],
      [4.8, 1.8],
      [5.9, 1.35],
      [6.8, 0.85],
    ])
      for (let i = 0; i < 6; i++) {
        const a = i * 1.047 + y * 1.3;
        grow(
          G,
          V(0, y - 0.12, 0),
          V(Math.cos(a), 0.16, Math.sin(a)).normalize(),
          r * 0.62,
          0.032 * (0.5 + r / 3),
          1,
          {
            bark,
            fork: [4],
            spread: 0.55,
            rise: 0.05,
            tip: 0.18,
            flat: 0.75,
            minY: 0.02,
            shrink: 0.55,
            thin: 0.6,
            taper: 0.65,
            twist: 0.5,
            mid: true,
          },
          ends,
          uvOf,
        );
      }
    leaves(G, ends, 4, 0.21, [4], '#a3bd62', { r: 0.34, f: 0.22, lay: 0.75 });
  },
};
