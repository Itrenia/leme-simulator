// Small rigid bodies for hands.js: boxes, balls, cylinders. Separating axes, clipped contacts, warm started impulses. No allocation in the inner loops worth mentioning.
import * as T from './three.module.min.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  hypot = Math.hypot;
export const GAP = 0.006,
  G = 9.81;
let ids = 1;
export class Body {
  /** shape 'box' | 'ball' | 'cyl' (axis = own y). h = half width, height, depth. mass 0 = does not move by itself. */
  constructor(shape, h, mass = 0) {
    this.id = ids++;
    this.shape = shape;
    this.p = V();
    this.q = new T.Quaternion();
    this.v = V();
    this.w = V();
    this.h = V(h.x, h.y, h.z);
    this.r = shape === 'ball' ? Math.max(h.x, h.y, h.z) : Math.max(h.x, h.z);
    if (shape === 'cyl') this.h.x = this.h.z = this.r;
    if (shape === 'ball') this.h.setScalar(this.r);
    this.ax = [V(1, 0, 0), V(0, 1, 0), V(0, 0, 1)];
    this.R = shape === 'ball' ? this.r : shape === 'cyl' ? hypot(this.r, this.h.y) : this.h.length();
    this.mu = 0.55;
    this.e = 0.15;
    this.g = 1;
    this.calm = 0;
    this.awake = false;
    this.on = null;
    this.touch = 0;
    this.hit = 0;
    this.hitBy = null;
    this.setMass(mass);
  }
  setMass(m) {
    this.mass = m;
    this.im = m > 0 ? 1 / m : 0;
    const f = (a) => Math.max(a, 0.025),
      x = f(this.h.x),
      y = f(this.h.y),
      z = f(this.h.z),
      r = f(this.r);
    this.ii = !m
      ? V()
      : this.shape === 'ball'
        ? V(1, 1, 1).multiplyScalar(2.5 / (m * r * r))
        : this.shape === 'cyl'
          ? V(12 / (m * (3 * r * r + 4 * y * y)), 2 / (m * r * r), 12 / (m * (3 * r * r + 4 * y * y)))
          : V(3 / (m * (y * y + z * z)), 3 / (m * (x * x + z * z)), 3 / (m * (x * x + y * y)));
    return this;
  }
  axes() {
    const { x, y, z, w } = this.q,
      a = this.ax;
    a[0].set(1 - 2 * (y * y + z * z), 2 * (x * y + w * z), 2 * (x * z - w * y));
    a[1].set(2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x));
    a[2].set(2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y));
    return this;
  }
  proj(n) {
    if (this.shape === 'ball') return this.r;
    const a = this.ax;
    if (this.shape === 'cyl') {
      const c = Math.abs(a[1].dot(n));
      return this.h.y * c + this.r * Math.sqrt(Math.max(0, 1 - c * c));
    }
    return this.h.x * Math.abs(a[0].dot(n)) + this.h.y * Math.abs(a[1].dot(n)) + this.h.z * Math.abs(a[2].dot(n));
  }
  /** Half the height it takes up as it lies now. */
  get up() {
    return this.proj(UP);
  }
  local(p, out) {
    const x = p.x - this.p.x,
      y = p.y - this.p.y,
      z = p.z - this.p.z,
      a = this.ax;
    return out.set(x * a[0].x + y * a[0].y + z * a[0].z, x * a[1].x + y * a[1].y + z * a[1].z, x * a[2].x + y * a[2].y + z * a[2].z);
  }
  world(l, out) {
    const a = this.ax;
    return out.copy(this.p).addScaledVector(a[0], l.x).addScaledVector(a[1], l.y).addScaledVector(a[2], l.z);
  }
  /** Inverse inertia times a world vector. */
  turn(v, out) {
    const a = this.ax,
      x = v.dot(a[0]) * this.ii.x,
      y = v.dot(a[1]) * this.ii.y,
      z = v.dot(a[2]) * this.ii.z;
    return out.set(0, 0, 0).addScaledVector(a[0], x).addScaledVector(a[1], y).addScaledVector(a[2], z);
  }
}
const UP = V(0, 1, 0),
  hh = (b, i) => (i === 0 ? b.h.x : i === 1 ? b.h.y : b.h.z);
// ---- contacts between two bodies. add(n from b to a, point, depth)
const L = V(),
  C = V(),
  N = V(),
  D = V(),
  t1 = V(),
  t2 = V(),
  t3 = V(),
  best = { o: 0, n: V(), kind: '', own: null, i: 0, j: 0 };
let A0, B0, ADD;
const put = (nx, ny, nz, p, depth) => ADD(nx, ny, nz, p, depth);
function ball(S, O, sgn) {
  O.local(S.p, L);
  let depth;
  const h = O.h;
  if (O.shape === 'box') {
    C.set(clamp(L.x, -h.x, h.x), clamp(L.y, -h.y, h.y), clamp(L.z, -h.z, h.z));
    if (C.equals(L)) {
      const a = h.x - Math.abs(L.x),
        b = h.y - Math.abs(L.y),
        c = h.z - Math.abs(L.z),
        m = Math.min(a, b, c);
      N.set(0, 0, 0);
      if (m === b) N.y = Math.sign(L.y) || 1;
      else if (m === a) N.x = Math.sign(L.x) || 1;
      else N.z = Math.sign(L.z) || 1;
      depth = S.r + m;
    } else {
      N.subVectors(L, C);
      const d = N.length();
      depth = S.r - d;
      N.multiplyScalar(1 / d);
    }
  } else {
    const rr = hypot(L.x, L.z),
      k = rr > O.r ? O.r / rr : 1;
    C.set(L.x * k, clamp(L.y, -h.y, h.y), L.z * k);
    if (k === 1 && C.y === L.y) {
      const a = O.r - rr,
        b = h.y - Math.abs(L.y);
      if (b < a) {
        N.set(0, Math.sign(L.y) || 1, 0);
        depth = S.r + b;
      } else {
        N.set(L.x, 0, L.z).normalize();
        depth = S.r + a;
      }
    } else {
      N.subVectors(L, C);
      const d = N.length() || 1e-6;
      depth = S.r - d;
      N.multiplyScalar(1 / d);
    }
  }
  if (depth < -GAP) return;
  const a = O.ax;
  D.set(0, 0, 0).addScaledVector(a[0], N.x).addScaledVector(a[1], N.y).addScaledVector(a[2], N.z);
  O.world(C, t1);
  put(D.x * sgn, D.y * sgn, D.z * sgn, t1, depth);
}
const n0 = V();
function test(x, y, z, kind, own, i = 0, j = 0) {
  const l = hypot(x, y, z);
  if (l < 1e-3) return true;
  n0.set(x / l, y / l, z / l);
  let s = n0.x * DX + n0.y * DY + n0.z * DZ;
  if (s < 0) {
    n0.negate();
    s = -s;
  }
  const o = A0.proj(n0) + B0.proj(n0) - s;
  if (o < -GAP) return false;
  const q = kind === 'edge' ? o * 1.05 + 0.003 : o;
  if (q < best.q - 1e-5) {
    best.q = q;
    best.o = o;
    best.n.copy(n0);
    best.kind = kind;
    best.own = own;
    best.i = i;
    best.j = j;
  }
  return true;
}
let DX = 0,
  DY = 0,
  DZ = 0;
const PTS = Array.from({ length: 24 }, () => V()),
  OUTP = Array.from({ length: 24 }, () => V()),
  S1 = [V(), V()],
  S2 = [V(), V()];
let np = 0;
/** The side of o that looks along d, as points in order. Returns how many. */
function side(o, d, P) {
  if (o.shape === 'cyl') {
    const a = o.ax[1],
      c = a.dot(d),
      s = c > 0 ? 1 : -1;
    t1.copy(d).addScaledVector(a, -c);
    let l = t1.length();
    if (l < 0.02) t1.copy(o.ax[0]);
    else t1.multiplyScalar(1 / l);
    t2.crossVectors(a, t1);
    const flat = Math.abs(c) < 0.6;
    if (flat) {
      t1.copy(d).addScaledVector(a, -c).normalize();
      for (const q of [1, -1])
        P[q === 1 ? 0 : 1]
          .copy(o.p)
          .addScaledVector(a, o.h.y * q)
          .addScaledVector(t1, o.r);
      return 2;
    }
    for (let k = 0; k < 6; k++)
      P[k]
        .copy(o.p)
        .addScaledVector(a, o.h.y * s)
        .addScaledVector(t1, Math.cos((k * Math.PI) / 3) * o.r)
        .addScaledVector(t2, Math.sin((k * Math.PI) / 3) * o.r);
    return 6;
  }
  let k = 0,
    m = -1;
  for (let i = 0; i < 3; i++) {
    const c = Math.abs(o.ax[i].dot(d));
    if (c > m) {
      m = c;
      k = i;
    }
  }
  const s = o.ax[k].dot(d) > 0 ? 1 : -1,
    u = (k + 1) % 3,
    v = (k + 2) % 3;
  t1.copy(o.p).addScaledVector(o.ax[k], s * hh(o, k));
  const a = hh(o, u),
    b = hh(o, v);
  P[0].copy(t1).addScaledVector(o.ax[u], a).addScaledVector(o.ax[v], b);
  P[1].copy(t1).addScaledVector(o.ax[u], -a).addScaledVector(o.ax[v], b);
  P[2].copy(t1).addScaledVector(o.ax[u], -a).addScaledVector(o.ax[v], -b);
  P[3].copy(t1).addScaledVector(o.ax[u], a).addScaledVector(o.ax[v], -b);
  return 4;
}
function cut(P, n, x, y, z, c) {
  // keep what lies under the plane x, y, z, c
  let k = 0;
  if (n === 1) {
    if (P[0].x * x + P[0].y * y + P[0].z * z <= c) return 1;
    return 0;
  }
  for (let i = 0; i < n; i++) {
    const a = P[i],
      b = P[(i + 1) % n],
      da = a.x * x + a.y * y + a.z * z - c,
      db = b.x * x + b.y * y + b.z * z - c;
    if (da <= 0) OUTP[k++].copy(a);
    if ((da < 0 && db > 0) || (da > 0 && db < 0)) {
      if (n === 2 && i === 1) continue;
      OUTP[k++].copy(a).lerp(b, da / (da - db));
    }
    if (k > 20) break;
  }
  for (let i = 0; i < k; i++) P[i].copy(OUTP[i]);
  return k;
}
function edgeOf(b, i, d, S) {
  if (b.shape === 'cyl') {
    t1.copy(d).addScaledVector(b.ax[1], -b.ax[1].dot(d)).normalize();
    for (const q of [0, 1])
      S[q]
        .copy(b.p)
        .addScaledVector(t1, b.r)
        .addScaledVector(b.ax[1], q ? b.h.y : -b.h.y);
    return;
  }
  t1.copy(b.p);
  for (let k = 0; k < 3; k++) if (k !== i) t1.addScaledVector(b.ax[k], (b.ax[k].dot(d) > 0 ? 1 : -1) * hh(b, k));
  S[0].copy(t1).addScaledVector(b.ax[i], -hh(b, i));
  S[1].copy(t1).addScaledVector(b.ax[i], hh(b, i));
}
function between(P, Q, out) {
  const d1 = t1.subVectors(P[1], P[0]),
    d2 = t2.subVectors(Q[1], Q[0]),
    r = t3.subVectors(P[0], Q[0]),
    a = d1.lengthSq(),
    e = d2.lengthSq(),
    f = d2.dot(r),
    c = d1.dot(r),
    b = d1.dot(d2),
    q = a * e - b * b;
  let s = q > 1e-9 ? clamp((b * f - c * e) / q, 0, 1) : 0.5,
    u = clamp((b * s + f) / (e || 1), 0, 1);
  s = clamp((b * u - c) / (a || 1), 0, 1);
  return out.copy(P[0]).addScaledVector(d1, s).lerp(D.copy(Q[0]).addScaledVector(d2, u), 0.5);
}
const DN = V(),
  RC = V();
function faceOf(ref, oth, Nr, k) {
  // ref's side with outward normal Nr against oth
  DN.copy(Nr).negate();
  np = side(oth, DN, PTS);
  RC.copy(ref.p).addScaledVector(Nr, ref.shape === 'cyl' ? ref.h.y : hh(ref, k));
  const c0 = RC.dot(Nr);
  if (ref.shape === 'cyl') {
    const a = ref.ax[0],
      b = ref.ax[2];
    for (let i = 0; i < 8 && np; i++) {
      const u = Math.cos(i * 0.7854),
        v = Math.sin(i * 0.7854),
        x = a.x * u + b.x * v,
        y = a.y * u + b.y * v,
        z = a.z * u + b.z * v;
      np = cut(PTS, np, x, y, z, RC.x * x + RC.y * y + RC.z * z + ref.r);
    }
  } else
    for (let i = 1; i < 3 && np; i++) {
      const u = ref.ax[(k + i) % 3],
        e = hh(ref, (k + i) % 3),
        c = RC.dot(u);
      np = cut(PTS, np, u.x, u.y, u.z, c + e);
      if (np) np = cut(PTS, np, -u.x, -u.y, -u.z, -c + e);
    }
  let any = false;
  const s = ref === B0 ? 1 : -1;
  for (let i = 0; i < np; i++) {
    const d = c0 - PTS[i].dot(Nr);
    if (d > -GAP) {
      any = true;
      put(Nr.x * s, Nr.y * s, Nr.z * s, PTS[i], d);
    }
  }
  return any;
}
const NN = V(),
  FC = V();
/** All contacts of a against b. add(nx, ny, nz, point, depth), the normal looks from b to a. */
export function collide(a, b, add) {
  const dx = a.p.x - b.p.x,
    dy = a.p.y - b.p.y,
    dz = a.p.z - b.p.z,
    R = a.R + b.R + GAP;
  if (dx * dx + dy * dy + dz * dz > R * R) return;
  A0 = a;
  B0 = b;
  ADD = add;
  if (a.shape === 'ball' && b.shape === 'ball') {
    const d = hypot(dx, dy, dz) || 1e-6,
      o = a.r + b.r - d;
    if (o > -GAP) put(dx / d, dy / d, dz / d, t1.copy(b.p).addScaledVector(t2.set(dx / d, dy / d, dz / d), b.r), o);
    return;
  }
  if (a.shape === 'ball') return ball(a, b, 1);
  if (b.shape === 'ball') return ball(b, a, -1);
  DX = dx;
  DY = dy;
  DZ = dz;
  best.q = best.o = 1e9;
  best.kind = '';
  const ca = a.shape === 'cyl',
    cb = b.shape === 'cyl';
  for (let i = 0; i < 3; i++) {
    if ((!cb || i === 1) && !test(b.ax[i].x, b.ax[i].y, b.ax[i].z, 'face', b, i)) return;
    if ((!ca || i === 1) && !test(a.ax[i].x, a.ax[i].y, a.ax[i].z, 'face', a, i)) return;
  }
  if (ca) {
    const x = a.ax[1];
    if (cb) L.set(dx, dy, dz);
    else {
      b.local(a.p, C);
      C.set(clamp(C.x, -b.h.x, b.h.x), clamp(C.y, -b.h.y, b.h.y), clamp(C.z, -b.h.z, b.h.z));
      b.world(C, L);
      L.subVectors(a.p, L);
    }
    L.addScaledVector(x, -x.dot(L));
    if (L.lengthSq() > 1e-6 && !test(L.x, L.y, L.z, 'rad', a)) return;
  }
  if (cb) {
    const x = b.ax[1];
    if (ca) L.set(dx, dy, dz);
    else {
      a.local(b.p, C);
      C.set(clamp(C.x, -a.h.x, a.h.x), clamp(C.y, -a.h.y, a.h.y), clamp(C.z, -a.h.z, a.h.z));
      a.world(C, L);
      L.subVectors(L, b.p);
    }
    L.addScaledVector(x, -x.dot(L));
    if (L.lengthSq() > 1e-6 && !test(L.x, L.y, L.z, 'rad', b)) return;
  }
  for (let i = 0; i < 3; i++) {
    if (ca && i !== 1) continue;
    for (let j = 0; j < 3; j++) {
      if (cb && j !== 1) continue;
      const u = a.ax[i],
        v = b.ax[j];
      if (!test(u.y * v.z - u.z * v.y, u.z * v.x - u.x * v.z, u.x * v.y - u.y * v.x, 'edge', null, i, j)) return;
    }
  }
  const n = NN.copy(best.n);
  if (best.kind === 'face') {
    FC.copy(n).multiplyScalar(best.own === b ? 1 : -1);
    if (faceOf(best.own, best.own === b ? a : b, FC, best.i)) return;
    best.i = best.j = 1;
    best.kind = 'point';
  }
  if (best.kind === 'rad') {
    const c = best.own,
      o = c === a ? b : a;
    FC.copy(n).multiplyScalar(c === a ? -1 : 1);
    /* from c to o */ if (o.shape === 'box') {
      let k = 0,
        m = -1;
      for (let i = 0; i < 3; i++) {
        const q = Math.abs(o.ax[i].dot(FC));
        if (q > m) {
          m = q;
          k = i;
        }
      }
      if (m > 0.97) {
        D.copy(o.ax[k]).multiplyScalar(o.ax[k].dot(FC) > 0 ? -1 : 1);
        FC.copy(D);
        if (faceOf(o, c, FC, k)) return;
        FC.copy(n).multiplyScalar(c === a ? -1 : 1);
      }
      let e = 0;
      m = 9;
      for (let i = 0; i < 3; i++) {
        const q = Math.abs(o.ax[i].dot(FC));
        if (q < m) {
          m = q;
          e = i;
        }
      }
      best.i = c === a ? 1 : e;
      best.j = c === a ? e : 1;
    } else best.i = best.j = 1;
  }
  D.copy(n).negate();
  const down = V0.copy(D);
  edgeOf(a, best.i, down, S1);
  edgeOf(b, best.j, n, S2);
  between(S1, S2, L);
  put(n.x, n.y, n.z, L, best.o);
}
const V0 = V();
// ---- solver
let CON = [],
  OLD = [],
  nc = 0,
  no = 0;
const MAP = new Map(),
  ra = V(),
  rb = V(),
  rv = V(),
  im1 = V(),
  im2 = V(),
  tg = V();
const mk = () => ({
  a: null,
  b: null,
  n: V(),
  u: V(),
  t: V(),
  p: V(),
  ra: V(),
  rb: V(),
  jn: 0,
  ju: 0,
  jt: 0,
  mn: 0,
  mu: 0,
  mt: 0,
  bias: 0,
  f: 0,
  next: null,
});
const velAt = (b, r, out) =>
  out.set(b.v.x + b.w.y * r.z - b.w.z * r.y, b.v.y + b.w.z * r.x - b.w.x * r.z, b.v.z + b.w.x * r.y - b.w.y * r.x);
function massOf(c, n) {
  let m = c.a.im + (c.b?.im ?? 0);
  im1.crossVectors(c.ra, n);
  m += im1.dot(c.a.turn(im1, im2));
  if (c.b?.im) {
    im1.crossVectors(c.rb, n);
    m += im1.dot(c.b.turn(im1, im2));
  }
  return m > 0 ? 1 / m : 0;
}
function push(c, n, j) {
  const a = c.a,
    b = c.b;
  im1.copy(n).multiplyScalar(j);
  a.v.addScaledVector(im1, a.im);
  im2.crossVectors(c.ra, im1);
  a.w.add(a.turn(im2, tg));
  if (b?.im) {
    b.v.addScaledVector(im1, -b.im);
    im2.crossVectors(c.rb, im1);
    b.w.sub(b.turn(im2, tg));
  }
}
const rel = (c, n) => {
  velAt(c.a, c.ra, ra);
  if (c.b) {
    velAt(c.b, c.rb, rb);
    ra.sub(rb);
  }
  return ra.dot(n);
};
function contact(a, b, dt, nx, ny, nz, p, depth) {
  const c = CON[nc] ?? (CON[nc] = mk());
  nc++;
  c.a = a;
  c.b = b;
  c.n.set(nx, ny, nz);
  c.p.copy(p);
  c.ra.subVectors(p, a.p);
  if (b) c.rb.subVectors(p, b.p);
  c.jn = c.ju = c.jt = 0;
  const k = a.id * 131071 + (b ? b.id : 0);
  for (let o = MAP.get(k), m = 0.0004; o; o = o.next) {
    const d = o.p.distanceToSquared(p);
    if (d < m && o.n.dot(c.n) > 0.9) {
      m = d;
      c.jn = o.jn;
      c.ju = o.ju;
      c.jt = o.jt;
    }
  }
  Math.abs(nx) > 0.7 ? c.u.set(ny, -nx, 0).normalize() : c.u.set(0, nz, -ny).normalize();
  c.t.crossVectors(c.n, c.u);
  c.mn = massOf(c, c.n);
  c.mu = massOf(c, c.u);
  c.mt = massOf(c, c.t);
  c.f = Math.sqrt(a.mu * (b ? b.mu : 0.6));
  const e = Math.max(a.e, b ? Math.min(b.e, a.e + 0.2) : 0),
    vn = rel(c, c.n);
  c.bias = depth < 0 ? depth / dt : Math.min(1.2, (Math.max(0, depth - 0.002) * 0.18) / dt);
  if (vn < -0.35 && depth > -0.004) c.bias = Math.max(c.bias, -vn * e);
  if (vn < -0.5) {
    if (-vn > a.hit) {
      a.hit = -vn;
      a.hitBy = b;
    }
    if (b && -vn > b.hit) {
      b.hit = -vn;
      b.hitBy = a;
    }
  }
  a.touch = 3;
  if (b) b.touch = 3;
  if (ny > 0.6) a.on = b;
  else if (ny < -0.6 && b) b.on = a;
  c.next = null;
}
/** One step of dt for the awake bodies. near(body, add(n.., point, depth, other|null)) reports floors and fixed or sleeping neighbours; pairs: [a, b] of awake ones. */
export function step(list, pairs, dt, near) {
  for (const b of list) {
    b.v.y -= G * b.g * dt;
    b.axes();
    b.touch--;
    b.on = b.touch > 0 ? b.on : null;
  }
  // last step's contacts by pair, for a warm start
  const o = OLD;
  OLD = CON;
  CON = o;
  no = nc;
  nc = 0;
  MAP.clear();
  for (let i = 0; i < no; i++) {
    const c = OLD[i],
      k = c.a.id * 131071 + (c.b ? c.b.id : 0);
    c.next = MAP.get(k) ?? null;
    MAP.set(k, c);
  }
  for (const b of list)
    near(b, (nx, ny, nz, p, d, other) => {
      if (nc < 600) contact(b, other ?? null, dt, nx, ny, nz, p, d);
    });
  for (const [a, b] of pairs)
    collide(a, b, (nx, ny, nz, p, d) => {
      if (nc < 600) contact(a, b, dt, nx, ny, nz, p, d);
    });
  for (let i = 0; i < nc; i++) {
    const c = CON[i];
    if (c.jn) push(c, c.n, c.jn);
    if (c.ju) push(c, c.u, c.ju);
    if (c.jt) push(c, c.t, c.jt);
  }
  for (let k = 0; k < 10; k++)
    for (let i = 0; i < nc; i++) {
      const c = CON[i],
        m = c.f * c.jn;
      let j = clamp(c.ju - rel(c, c.u) * c.mu, -m, m),
        d = j - c.ju;
      c.ju = j;
      push(c, c.u, d);
      j = clamp(c.jt - rel(c, c.t) * c.mt, -m, m);
      d = j - c.jt;
      c.jt = j;
      push(c, c.t, d);
      j = Math.max(0, c.jn - (rel(c, c.n) - c.bias) * c.mn);
      d = j - c.jn;
      c.jn = j;
      push(c, c.n, d);
    }
  for (const b of list) {
    const s = b.v.length(),
      top = 12;
    if (s > top) b.v.multiplyScalar(top / s);
    const w = b.w.length();
    if (w > 25) b.w.multiplyScalar(25 / w);
    if (!(s < 1e4) || !(w < 1e4)) {
      b.v.set(0, 0, 0);
      b.w.set(0, 0, 0);
    }
    if (b.touch > 1) {
      b.w.multiplyScalar(Math.exp(-dt * (b.shape === 'ball' ? (b.roll ?? 0.7) : b.shape === 'cyl' ? 1.3 : 2.2)));
      if (b.shape === 'ball') {
        const q = Math.exp(-dt * (b.roll ?? 0.7) * 0.5);
        b.v.x *= q;
        b.v.z *= q;
      }
    } else b.w.multiplyScalar(Math.exp(-dt * 0.4));
    if (b.drag) b.v.multiplyScalar(Math.exp(-dt * b.drag * (b.v.length() + 0.3)));
    b.p.addScaledVector(b.v, dt);
    const q = b.q,
      x = b.w.x * dt * 0.5,
      y = b.w.y * dt * 0.5,
      z = b.w.z * dt * 0.5,
      { x: qx, y: qy, z: qz, w: qw } = q;
    q.set(
      qx + x * qw + y * qz - z * qy,
      qy + y * qw + z * qx - x * qz,
      qz + z * qw + x * qy - y * qx,
      qw - x * qx - y * qy - z * qz,
    ).normalize();
  }
}
export const contacts = () => nc;
