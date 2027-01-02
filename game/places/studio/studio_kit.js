// Fast builder with nested frames, and all the furniture and clutter of the studio.
import * as T from '../../engine/three.module.min.js';
import { A, B, C, rr } from './studio_art.js';
import { Build, LOW } from '../../engine/kit.js';
import { P } from './studio_props.js';
const lin = new Map(),
  col = (c) => {
    let v = lin.get(c);
    if (!v) {
      const k = new T.Color(c);
      lin.set(c, (v = [k.r, k.g, k.b]));
    }
    return v;
  };
export const pick = (a) => a[Math.floor(rr(a.length)) % a.length],
  PI = Math.PI;
const FACES = [
  [
    1,
    0,
    0,
    [
      [1, -1, 1],
      [1, -1, -1],
      [1, 1, -1],
      [1, 1, 1],
    ],
  ],
  [
    -1,
    0,
    0,
    [
      [-1, -1, -1],
      [-1, -1, 1],
      [-1, 1, 1],
      [-1, 1, -1],
    ],
  ],
  [
    0,
    1,
    0,
    [
      [-1, 1, 1],
      [1, 1, 1],
      [1, 1, -1],
      [-1, 1, -1],
    ],
  ],
  [
    0,
    -1,
    0,
    [
      [-1, -1, -1],
      [1, -1, -1],
      [1, -1, 1],
      [-1, -1, 1],
    ],
  ],
  [
    0,
    0,
    1,
    [
      [-1, -1, 1],
      [1, -1, 1],
      [1, 1, 1],
      [-1, 1, 1],
    ],
  ],
  [
    0,
    0,
    -1,
    [
      [1, -1, -1],
      [-1, -1, -1],
      [-1, 1, -1],
      [1, 1, -1],
    ],
  ],
];
export const F = { x: 0, z: 0, r: 0, c: 1, s: 0, off: false }; // off: the chairs that follow belong to somebody and stay
/** Local (x, z) of the current frame in world metres. */
export const W = (x, z) => [F.x + x * F.c + z * F.s, F.z - x * F.s + z * F.c];
export function at(x, z, r, fn) {
  const o = { ...F },
    [wx, wz] = W(x, z);
  Object.assign(F, { x: wx, z: wz, r: o.r + r });
  F.c = Math.cos(F.r);
  F.s = Math.sin(F.r);
  const v = fn();
  Object.assign(F, o);
  return v;
}
export function world(x, z, r, fn) {
  const o = { ...F };
  Object.assign(F, { x: 0, z: 0, r: 0, c: 1, s: 0 });
  const v = at(x, z, r, fn);
  Object.assign(F, o);
  return v;
}
function rot(ry, rx, rz) {
  const a = Math.cos(ry),
    b = Math.sin(ry),
    c = Math.cos(rx),
    d = Math.sin(rx),
    e = Math.cos(rz),
    f = Math.sin(rz);
  return [a * e + b * d * f, b * d * e - a * f, b * c, c * f, c * e, -d, a * d * f - b * e, b * f + a * d * e, a * c];
}
export class G {
  constructor(uv) {
    this.p = [];
    this.n = [];
    this.c = [];
    this.i = [];
    this.z = [this.i];
    this.k = 0;
    this.uv = uv ? [] : null;
  }
  /** Several index lists over one vertex buffer: what is far away can be left out. Returns the zone before. */
  zone(k) {
    const o = this.k;
    this.i = this.z[k] ??= [];
    this.k = k;
    return o;
  }
  v(x, y, z, a, b, c, k, m = 1) {
    this.p.push(x, y, z);
    this.n.push(a, b, c);
    this.c.push(k[0] * m, k[1] * m, k[2] * m);
    return this.p.length / 3 - 1;
  }
  /** Box standing on y. skip: face left out (3 = underside, 2 = top, -1 = none). */
  box(color, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0, skip = 3) {
    const m = rot(F.r + ry, rx, rz),
      [wx, wz] = W(x, z),
      k = col(color),
      cy = y + h / 2;
    for (let f = 0; f < 6; f++) {
      if (f === skip) continue;
      const q = FACES[f],
        nx = m[0] * q[0] + m[1] * q[1] + m[2] * q[2],
        ny = m[3] * q[0] + m[4] * q[1] + m[5] * q[2],
        nz = m[6] * q[0] + m[7] * q[1] + m[8] * q[2];
      let s = 0;
      q[3].forEach((e, j) => {
        const a = (e[0] * w) / 2,
          b = (e[1] * h) / 2,
          c = (e[2] * d) / 2,
          i = this.v(
            wx + m[0] * a + m[1] * b + m[2] * c,
            cy + m[3] * a + m[4] * b + m[5] * c,
            wz + m[6] * a + m[7] * b + m[8] * c,
            nx,
            ny,
            nz,
            k,
            e[1] < 0 && f !== 3 ? 0.8 : 1,
          );
        if (!j) s = i;
      });
      this.i.push(s, s + 1, s + 2, s, s + 2, s + 3);
    }
    return this;
  }
  /** Round thing: r0 below, r1 above. */
  cyl(color, x, y, z, r0, h, r1 = r0, n = 8, cap = 1, rx = 0, rz = 0) {
    const [wx, wz] = W(x, z),
      m = rot(F.r, rx, rz),
      k = col(color),
      cy = y + h / 2,
      put = (r, yy, a, nx, ny, nz, e) => {
        const u = Math.cos(a) * r,
          w = Math.sin(a) * r,
          b = yy - h / 2;
        return this.v(
          wx + m[0] * u + m[1] * b + m[2] * w,
          cy + m[3] * u + m[4] * b + m[5] * w,
          wz + m[6] * u + m[7] * b + m[8] * w,
          m[0] * nx + m[1] * ny + m[2] * nz,
          m[3] * nx + m[4] * ny + m[5] * nz,
          m[6] * nx + m[7] * ny + m[8] * nz,
          k,
          e,
        );
      };
    const s = this.p.length / 3;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * 2 * PI,
        c = Math.cos(a),
        d = Math.sin(a);
      put(r0, 0, a, c, 0, d, 0.8);
      put(r1, h, a, c, 0, d, 1);
    }
    for (let i = 0; i < n; i++) {
      const q = s + i * 2;
      this.i.push(q, q + 1, q + 3, q, q + 3, q + 2);
    }
    for (const [on, yy, r, ny] of [
      [cap & 1, h, r1, 1],
      [cap & 2, 0, r0, -1],
    ])
      if (on) {
        const o = this.p.length / 3;
        for (let i = 0; i < n; i++) put(r, yy, (i / n) * 2 * PI, 0, ny, 0, 1);
        for (let i = 1; i < n - 1; i++) ny > 0 ? this.i.push(o, o + i + 1, o + i) : this.i.push(o, o + i, o + i + 1);
      }
    return this;
  }
  ball(color, x, y, z, a, b, c, ry = 0, n = 8, k = 5, e = 1) {
    const pw = (v) => Math.sign(v) * Math.abs(v) ** e;
    const g = this,
      [wx, wz] = W(x, z),
      m = rot(F.r + ry, 0, 0),
      q = col(color),
      s = g.p.length / 3;
    for (let j = 0; j <= k; j++)
      for (let i = 0; i <= n; i++) {
        const t = (j / k) * PI,
          u = (i / n) * 2 * PI,
          X = pw(Math.sin(t)) * pw(Math.cos(u)),
          Y = pw(Math.cos(t)),
          Z = pw(Math.sin(t)) * pw(Math.sin(u));
        let nx = X / a,
          ny = Y / b,
          nz = Z / c;
        const l = Math.hypot(nx, ny, nz);
        nx /= l;
        ny /= l;
        nz /= l;
        g.v(
          wx + m[0] * X * a + m[2] * Z * c,
          y + Y * b,
          wz + m[6] * X * a + m[8] * Z * c,
          m[0] * nx + m[2] * nz,
          ny,
          m[6] * nx + m[8] * nz,
          q,
          0.82 + 0.18 * (Y * 0.5 + 0.5),
        );
      }
    for (let j = 0; j < k; j++)
      for (let i = 0; i < n; i++) {
        const e = s + j * (n + 1) + i;
        g.i.push(e, e + 1, e + n + 2, e, e + n + 2, e + n + 1);
      }
    return g;
  }
  /** Thin bar between two local points. */
  bar(color, x0, y0, z0, x1, y1, z1, t = 0.02) {
    const dx = x1 - x0,
      dy = y1 - y0,
      dz = z1 - z0,
      l = Math.hypot(dx, dy, dz),
      yaw = Math.atan2(dx, dz),
      pit = -Math.asin(dy / l);
    return this.box(color, (x0 + x1) / 2, (y0 + y1) / 2 - t / 2, (z0 + z1) / 2, t, t, l, yaw, pit, 0, -1);
  }
  /** Flat polygon through local points [x, y, z], seen from the side where they run anticlockwise. */
  poly(color, pts) {
    const k = col(color),
      q = pts.map(([x, y, z]) => {
        const [a, b] = W(x, z);
        return [a, y, b];
      }),
      [a, b, c] = q,
      u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]],
      n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]],
      l = Math.hypot(...n) || 1,
      s = this.p.length / 3;
    q.forEach((e) => this.v(e[0], e[1], e[2], n[0] / l, n[1] / l, n[2] / l, k));
    for (let i = 1; i < q.length - 1; i++) this.i.push(s, s + i, s + i + 1);
    return this;
  }
  /** Horizontal polygon of world points, any shape. */
  flat(color, pts, y, up = true, uvOf) {
    const k = col(color),
      s = this.p.length / 3;
    pts.forEach(([x, z]) => {
      this.v(x, y, z, 0, up ? 1 : -1, 0, k);
      if (this.uv) this.uv.push(...(uvOf ? uvOf(x, z) : [0, 0]));
    });
    for (const t of T.ShapeUtils.triangulateShape(
      pts.map((p) => new T.Vector2(p[0], p[1])),
      [],
    )) {
      const [a, b, c] = t.map((i) => pts[i]),
        cr = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      cr < 0 === up ? this.i.push(s + t[0], s + t[1], s + t[2]) : this.i.push(s + t[0], s + t[2], s + t[1]);
    }
    return this;
  }
  /** Picture out of an atlas; middle at x, y, z; faces local +z before turning. */
  quad(R, x, y, z, w, h, ry = 0, rx = 0, rz = 0, k = 1) {
    const m = rot(F.r + ry, rx, rz),
      [wx, wz] = W(x, z),
      s = this.p.length / 3,
      e = 0.8;
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].forEach(([a, b]) => {
      const u = (a * w) / 2,
        v = (b * h) / 2;
      this.v(wx + m[0] * u + m[1] * v, y + m[3] * u + m[4] * v, wz + m[6] * u + m[7] * v, m[2], m[5], m[8], [k, k, k]);
      this.uv.push((R[0] + (a < 0 ? e : R[2] - e)) / 1024, 1 - (R[1] + (b > 0 ? e : R[3] - e)) / 1024);
    });
    this.i.push(s, s + 1, s + 2, s, s + 2, s + 3);
    return this;
  }
  geo() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    if (this.uv) g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2));
    if (this.z.length > 1)
      return this.z.map((l) => {
        const o = new T.BufferGeometry();
        for (const n in g.attributes) o.setAttribute(n, g.attributes[n]);
        o.setIndex(new T.Uint32BufferAttribute(l, 1));
        const bb = new T.Box3(),
          v = new T.Vector3();
        for (const i of l) bb.expandByPoint(v.set(this.p[i * 3], this.p[i * 3 + 1], this.p[i * 3 + 2]));
        o.boundingBox = bb;
        o.boundingSphere = bb.getBoundingSphere(new T.Sphere());
        return o;
      });
    g.setIndex(this.p.length / 3 > 65535 ? new T.Uint32BufferAttribute(this.i, 1) : new T.Uint16BufferAttribute(this.i, 1));
    g.computeBoundingSphere();
    return g;
  }
}
/** The same calls as G, but every shape goes into one Build per zone: bevels, round things that are round, and a surface for each material. */
export class Z {
  constructor() {
    this.z = [];
    this.zone(0);
  }
  zone(k) {
    const o = this.k ?? 0;
    if (!this.z[k]) {
      this.z[k] = new Build();
      if (!LOW) this.z[k].room(60000, 220000);
    }
    this.b = this.z[k];
    this.k = k;
    return o;
  }
  surface(n) {
    this.b.surface(n);
    return this;
  }
  box(color, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0, skip = 3) {
    const [X, Q] = W(x, z);
    this.b.box(color, X, y, Q, w, h, d, F.r + ry, rx, rz);
    return this;
  }
  rbox(color, x, y, z, w, h, d, r = 0.02, ry = 0, rx = 0, rz = 0) {
    const [X, Q] = W(x, z);
    this.b.rbox(color, X, y, Q, w, h, d, r, F.r + ry, rx, rz);
    return this;
  }
  cyl(color, x, y, z, r0, h, r1 = r0, n = 8, cap = 1, rx = 0, rz = 0) {
    const [X, Q] = W(x, z);
    if (cap) this.b.cyl(color, X, y, Q, r0, h, r1, n, F.r, rx, rz);
    else this.b.add(new T.CylinderGeometry(r1, r0, h, n, 1, true), color, X, y + h / 2, Q, F.r, rx, rz);
    return this;
  }
  ball(color, x, y, z, a, b, c, ry = 0, n = 8, k = 5, e = 1) {
    const [X, Q] = W(x, z);
    if (e === 1) this.b.ball(color, X, y, Q, [a, b, c], !LOW && n > 0 && Math.max(a, b, c) < 0.03 ? -(n + 3) : n, F.r + ry);
    else {
      const g = new T.SphereGeometry(1, LOW ? n : 40, LOW ? k : 24),
        p = g.attributes.position,
        m = g.attributes.normal,
        pw = (v) => Math.sign(v) * Math.abs(v) ** e;
      for (let i = 0; i < p.count; i++) {
        const u = pw(p.getX(i)),
          v = pw(p.getY(i)),
          w = pw(p.getZ(i));
        p.setXYZ(i, u * a, v * b, w * c);
        const q = 2 / e - 1,
          s = (t) => Math.sign(t) * Math.abs(t) ** q;
        m.setXYZ(i, s(u) / a, s(v) / b, s(w) / c);
      }
      g.type = 'Own';
      g.normalizeNormals();
      this.b.surface('fabric').add(g, color, X, y, Q, F.r + ry);
      this.b.surface();
    }
    return this;
  }
  bar(color, x0, y0, z0, x1, y1, z1, t = 0.02) {
    const [a, b] = W(x0, z0),
      [c, d] = W(x1, z1);
    this.b.bar(color, [a, y0, b], [c, y1, d], t / 2, 6);
    return this;
  }
  tube(color, pts, r, o) {
    this.b.tube(
      color,
      pts.map(([x, y, z]) => {
        const [a, b] = W(x, z);
        return [a, y, b];
      }),
      r,
      o,
    );
    return this;
  }
  /** A finished Build, copied to a place in the frame. */
  put(b, x, y, z, ry = 0, s = 1) {
    const [X, Q] = W(x, z);
    this.b.copy(b, X, y, Q, F.r + ry, s);
    return this;
  }
  poly(color, pts) {
    const b = this.b,
      q = pts.map(([x, y, z]) => {
        const [a, c] = W(x, z);
        return [a, y, c];
      }),
      [o, e, f] = q,
      u = [e[0] - o[0], e[1] - o[1], e[2] - o[2]],
      w = [f[0] - o[0], f[1] - o[1], f[2] - o[2]],
      n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    b.room(q.length, q.length * 3);
    b.begin(color, new T.Matrix4(), b.kind || 1);
    const flat = Math.abs(n[1]) > Math.hypot(n[0], n[2]);
    for (const e of q)
      b.put(e[0], e[1], e[2], n[0], n[1], n[2], Math.abs(n[0]) > Math.abs(n[2]) && !flat ? e[2] : e[0], flat ? e[2] : e[1]);
    for (let i = 1; i < q.length - 1; i++) b.tri3(0, i, i + 1);
    b.end();
    return this;
  }
  flat(color, pts, y, up = true) {
    const b = this.b,
      S = T.ShapeUtils.triangulateShape(
        pts.map((p) => new T.Vector2(p[0], p[1])),
        [],
      );
    b.room(pts.length, S.length * 3);
    b.begin(color, new T.Matrix4(), b.kind || 2);
    for (const [x, z] of pts) b.put(x, y, z, 0, up ? 1 : -1, 0, x, z);
    for (const t of S) {
      const [m, n, c] = t.map((i) => pts[i]),
        cr = (n[0] - m[0]) * (c[1] - m[1]) - (n[1] - m[1]) * (c[0] - m[0]);
      cr < 0 === up ? b.tri3(t[0], t[1], t[2]) : b.tri3(t[0], t[2], t[1]);
    }
    b.end();
    return this;
  }
  meshes(mat) {
    return this.z.map((b) => b.mesh(mat, true));
  }
}
/** Boxes that move: one instanced mesh. add() before mesh(), set() any time. */
export class Movers {
  constructor(mat) {
    this.mat = mat;
    this.list = [];
  }
  add(color, x, y, z, w, h, d, ry = 0, rx = 0) {
    const [wx, wz] = W(x, z),
      o = { color, x: wx, y, z: wz, w, h, d, ry: F.r + ry, rx, on: true, i: this.list.length };
    this.list.push(o);
    o.set = (q) => {
      Object.assign(o, q);
      if (this.m) this.put(o);
      return o;
    };
    return o;
  }
  put(o) {
    const k = o.on ? 1 : 0;
    this.m.setMatrixAt(
      o.i,
      new T.Matrix4().compose(
        new T.Vector3(o.x, o.y + o.h / 2, o.z),
        new T.Quaternion().setFromEuler(new T.Euler(o.rx, o.ry, o.rz ?? 0, 'YXZ')),
        new T.Vector3(o.w * k, o.h * k, o.d * k),
      ),
    );
    this.m.setColorAt(o.i, new T.Color(o.color));
    this.m.instanceMatrix.needsUpdate = true;
    this.m.instanceColor.needsUpdate = true;
  }
  mesh() {
    this.m = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), this.mat, this.list.length);
    this.list.forEach((o) => this.put(o));
    this.m.frustumCulled = false;
    return this.m;
  }
}

// ---------------------------------------------------------------- furniture. b = painted, a = drawings, q = notices and mats, s = screens, g = glow
export const GREY = ['#a8a59d', '#8f8d87', '#c3bfb4'],
  WOOD = '#cfae7c',
  BALSA = '#e2c998',
  FOAM = '#9cc7de',
  BROWN = '#b78d5c',
  WHITE = '#f3f1ea',
  SILVER = '#b7babc',
  DARK = '#2b2e31',
  TOP = 0.745,
  H = -PI / 2;
export function kit(L, shade) {
  const { b, a, q, s, g, c } = L,
    K = {}; // c = the second sheet of drawings
  K.chairs = [];
  K.stools = [];
  K.bins = [];
  K.lamps = [];
  K.chair = (x, z, r = 0) => {
    const [X, Z] = W(x, z);
    K.chairs.push([X, Z, F.r + r, !!F.off]);
    shade(x, z, 0.5, 0.5, r);
  };
  K.table = (w, d, h = TOP, top = '#d3d0c8') => {
    const [X, Q] = W(0, 0);
    b.surface('plastic').b.rbox(top, X, h - 0.028, Q, w, 0.028, d, 0.009, F.r);
    b.surface('timber')
      .box('#c9ae82', 0, h - 0.0215, 0, w + 0.001, 0.015, d + 0.001)
      .surface('metal');
    for (const i of [-1, 1]) {
      for (const j of [-1, 1]) {
        b.rbox(SILVER, i * (w / 2 - 0.07), 0.006, j * (d / 2 - 0.07), 0.045, h - 0.034, 0.045, 0.006);
        b.cyl('#33363a', i * (w / 2 - 0.07), 0, j * (d / 2 - 0.07), 0.018, 0.008, 0.016, 10);
      }
      b.rbox(SILVER, i * (w / 2 - 0.07), h - 0.09, 0, 0.035, 0.055, d - 0.18, 0.005);
    }
    b.surface();
    shade(0, 0, w, d);
  };
  K.mat = (x, z, w = 0.6, d = 0.42, ry = 0, y = TOP) => {
    b.surface('plastic').rbox('#27634a', x, y, z, w, 0.004, d, 0.0019, ry).surface();
    q.quad(B.mat, x, y + 0.0052, z, w * 0.985, d * 0.98, ry, H);
  };
  K.paper = (R, x, z, w, h, ry = 0, y = TOP + 0.004) => {
    const tall = h > w;
    if (rr() < 0.5 && w > 0.25) c.quad(C[(tall ? 'p' : 'l') + (K.next[tall ? 1 : 0]++ % 12)], x, y + rr(0.002), z, w, h, ry, H);
    else a.quad(R, x, y + rr(0.002), z, w, h, ry, H);
  };
  K.laptop = (x, z, ry, scr, y = TOP) =>
    at(x, z, ry, () => {
      b.put(P.laptop(pick(['#b9bcc0', '#3a3d42', '#8d9196'])), 0, y, 0);
      s.quad(scr, 0, y + 0.1265, -0.1475, 0.322, 0.2, 0, -0.32, 0, 0.95);
      if (rr() < 0.5) {
        b.put(P.mouse(pick(['#35383c', '#e9e9e6'])), 0.24, y, 0.03, rr(-0.2, 0.2));
      }
    });
  K.monitor = (x, z, ry, scr, w = 0.6, y = TOP) =>
    at(x, z, ry, () => {
      b.put(P.monitor(w), 0, y, 0);
      s.quad(scr, 0, y + 0.13 + w * 0.3, 0.0142, w - 0.022, w * 0.6 - 0.022);
    });
  K.keys = (x, z, ry = 0) =>
    at(x, z, ry, () => {
      b.put(P.keyboard(pick(['#35383c', '#35383c', '#e9e9e6'])), 0, TOP, 0);
      b.put(P.mouse(), 0.28, TOP, 0.01, 0.1);
    });
  K.ruler = (x, z, l = 0.62, ry = 0, y = TOP + 0.006) => b.put(P.ruler(l), x, y, z, ry + PI / 2);
  K.knife = (x, z, ry = 0, y = TOP + 0.006) => b.put(P.knife(pick(['#e9b32e', '#d8462f', '#2f3337', '#3b86b5'])), x, y, z, ry + PI / 2);
  K.blades = (x, z) => {
    for (let i = 0; i < 4; i++) b.put(P.bit(), x + rr(-0.05, 0.05), TOP + 0.006, z + rr(-0.05, 0.05), rr(3));
  };
  K.glue = (x, z, y = TOP) => b.put(P.glue(), x, y, z, rr(6));
  K.super = (x, z, y = TOP) => b.put(P.superg(), x, y, z, rr(6));
  K.can = (x, z, c = '#3c79b5', y = TOP) => b.put(P.can(c), x, y, z);
  K.noodle = (x, z, y = TOP) =>
    at(x, z, rr(6), () => {
      b.put(P.noodle(pick(['#d9402e', '#e8b325', '#4f9a4b'])), 0, y, 0);
      b.surface('plastic')
        .cyl('#c98a3c', 0, y + 0.03, 0, 0.036, 0.03, 0.04, 12)
        .surface();
      if (rr() < 0.7) {
        b.bar('#d9b98a', -0.02, y + 0.102, 0, 0.12, y + 0.108, 0.01, 0.0055);
        b.bar('#d9b98a', -0.02, y + 0.102, 0.012, 0.115, y + 0.108, 0.03, 0.0055);
      }
    });
  K.kopi = (x, z, y = TOP) => b.put(P.kopi(pick(['#6b4022', '#8a5a34', '#c08a52'])), x, y, z, rr(6));
  K.boba = (x, z, y = TOP) => b.put(P.boba(pick(['#c99a6b', '#c99a6b', '#e3b7a0', '#9fb87a'])), x, y, z, rr(6));
  K.mug = (x, z, y = TOP) => {
    b.put(P.mug(pick(['#efefe9', '#e2573a', '#3f6f8f', '#e6b84a'])), x, y, z, rr(6));
    b.cyl('#3b2416', x, y + 0.03, z, 0.0355, 0.034, 0.0358, 12);
  };
  K.bottle = (x, z, y = TOP) => b.put(P.bottle(pick(['#3f7f8f', '#d9674a', '#2c2f33', '#e8d9c0', '#8fa58a'])), x, y, z, rr(6));
  K.pens = (x, z, y = TOP) => {
    b.put(P.cup(pick(['#4b4f54', '#d8d5cc', '#7c5d78'])), x, y, z);
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + rr(0.5),
        c = pick(['#d8352a', '#26292c', '#2b62a8', '#e8b325', '#f1efe8', '#4f9a6b']),
        l = rr(0.13, 0.17),
        k = 0.17;
      b.surface(i % 3 ? 'plastic' : 'timber').bar(
        c,
        x - Math.cos(a) * 0.012,
        y + 0.008,
        z - Math.sin(a) * 0.012,
        x + Math.cos(a) * (0.03 + l * k * 0.4),
        y + l,
        z + Math.sin(a) * (0.03 + l * k * 0.4),
        0.0085,
      );
    }
    b.surface();
  };
  K.stack = (x, z, w = 0.42, d = 0.3, n = 4, ry = 0, y = TOP, c) => {
    for (let i = 0; i < n; i++)
      b.box(c ?? pick(GREY), x + rr(-0.015, 0.015), y + i * 0.008, z + rr(-0.015, 0.015), w, 0.008, d, ry + rr(-0.09, 0.09));
  };
  K.scraps = (x, z, r = 0.2, n = 7, y = TOP) => {
    for (let i = 0; i < n; i++)
      b.box(
        pick([WHITE, GREY[0], BALSA, FOAM, BROWN, GREY[2]]),
        x + rr(-r, r),
        y + 0.002 + i * 0.0005,
        z + rr(-r, r),
        rr(0.03, 0.13),
        0.005,
        rr(0.015, 0.05),
        rr(3),
      );
  };
  K.roll = (x, y, z, l, ry, c = '#efe8cb', r = 0.028) => b.put(P.roll(Math.round(l * 10) / 10, c, r), x, y, z, ry);
  K.lamp = (x, z, ry = 0) => {
    K.lamps.push([...W(x, z), F.r + ry, pick(['#2c2f33', '#e8e5dd', '#d9462f'])]);
  };
  K.phones = (x, z) => b.put(P.phones(pick(['#2a2c30', '#e9e6de'])), x, TOP, z, rr(-0.4, 0.4));
  K.plushie = (x, z, y = TOP) => b.put(P.plushie(pick(['#f0b8c4', '#a9cbe0', '#e8c48a'])), x, y, z, rr(-0.5, 0.5));
  // models
  const block = (c, x, y, z, w, h, d, r = 0) => b.box(c, x, y, z, w, h, d, r);
  K.site = (x, z, sz, ry = 0, y = TOP, hero = pick(['#fbfaf5', '#d9693f', '#e9c46a'])) =>
    at(x, z, ry, () => {
      const u = sz / 6;
      block('#a08a68', 0, y, 0, sz, 0.02, sz);
      block('#cfc9ba', 0, y + 0.02, 0, sz * 0.96, 0.006, sz * 0.96);
      const t = y + 0.026;
      for (let i = 0; i < 5; i++)
        for (let j = 0; j < 5; j++) {
          if (i === 2 && j > 0 && j < 4) continue;
          if (rr() < 0.18) continue;
          block(
            pick([GREY[2], '#d6cfbf', '#c2ad86']),
            (i - 2) * u * 1.08,
            t,
            (j - 2) * u * 1.08,
            u * rr(0.5, 0.8),
            u * rr(0.25, 1.1),
            u * rr(0.5, 0.85),
          );
        }
      block(hero, 0, t, -u * 0.7, u * 0.7, u * 0.9, u * 1.4);
      block(hero, u * 0.1, t + u * 0.9, -u * 0.5, u * 0.9, u * 0.5, u * 0.8);
      block(hero, 0, t, u * 0.8, u * 0.7, u * 0.5, u);
      for (let i = 0; i < 4; i++) {
        const c = i % 2;
        b.ball('#7d9463', (c ? 1 : -1) * u * 0.52, t + u * 0.3, (i - 1.5) * u * 1.05, u * 0.17, u * 0.19, u * 0.17, 0, 6, 4);
        b.bar(
          '#7a5a3a',
          (c ? 1 : -1) * u * 0.52,
          t,
          (i - 1.5) * u * 1.05,
          (c ? 1 : -1) * u * 0.52,
          t + u * 0.16,
          (i - 1.5) * u * 1.05,
          0.003,
        );
      }
    });
  K.mass = (x, z, i, y = TOP, c = FOAM, k = 1) =>
    at(x, z, rr(-0.12, 0.12), () => {
      const e = 0.045 * k;
      block('#ddd8cb', 0, y, 0, e * 2.6, 0.006, e * 2.6);
      const t = y + 0.006;
      [
        [() => block(c, 0, t, 0, e * 1.3, e * 2.4, e * 1.1)],
        [() => (block(c, 0, t, 0, e * 1.6, e, e * 1.5), block(c, e * 0.25, t + e, 0, e, e * 1.7, e * 1.2))],
        [() => (block(c, -e * 0.4, t, 0, e * 0.8, e * 2.2, e * 1.8), block(c, e * 0.5, t, e * 0.45, e, e * 1.2, e * 0.8))],
        [
          () => (
            block(c, 0, t, -e * 0.5, e * 1.7, e * 2.6, e * 0.7),
            block(c, 0, t, e * 0.2, e * 1.7, e * 1.6, e * 0.7),
            block(c, 0, t, e * 0.8, e * 1.7, e * 0.7, e * 0.5)
          ),
        ],
        [
          () => (
            block(c, -e * 0.6, t, 0, e * 0.5, e * 2, e * 1.4),
            block(c, e * 0.6, t, 0, e * 0.5, e * 2, e * 1.4),
            block(c, 0, t + e * 2, 0, e * 1.9, e * 0.7, e * 1.5)
          ),
        ],
        [
          () => (
            block(c, 0, t, 0, e * 1.6, e * 0.6, e * 1.6),
            block(c, 0, t + e * 0.6, 0, e * 1.3, e * 0.6, e * 1.3, 0.3),
            block(c, 0, t + e * 1.2, 0, e, e * 0.6, e, 0.6),
            block(c, 0, t + e * 1.8, 0, e * 0.8, e * 0.6, e * 0.8, 0.9)
          ),
        ],
      ][i % 6][0]();
    });
  K.tower = (x, z, ry = 0, y = TOP, k = 1, n = 5) =>
    at(x, z, ry, () => {
      const w = 0.2 * k,
        h = 0.062 * k;
      block(BROWN, 0, y, 0, w * 1.7, 0.012, w * 1.5);
      for (let i = 0; i <= n; i++) {
        const f = i === 0 ? 1 : 1 - (i % 3) * 0.12;
        block(i % 2 ? WHITE : '#e8dcc3', (i % 3) * 0.012 * k, y + 0.012 + i * h, 0, w * f, 0.006, w * 0.8 * f);
        if (i < n)
          for (const [p, r] of [
            [-1, -1],
            [1, -1],
            [-1, 1],
            [1, 1],
          ])
            block(BALSA, p * w * 0.36, y + 0.018 + i * h, r * w * 0.27, 0.005, h - 0.006, 0.005);
        if (i < n && i % 2)
          for (let j = 0; j < 4; j++) block(WOOD, -w * 0.4 + j * w * 0.26, y + 0.018 + i * h, w * 0.33, 0.003, h - 0.006, 0.006);
      }
      block(WHITE, w * 0.15, y + 0.012, 0, w * 0.22, h * (n + 0.5), w * 0.22);
    });
  K.pavilion = (x, z, ry = 0, y = TOP, k = 1) =>
    at(x, z, ry, () => {
      block(GREY[0], 0, y, 0, 0.34 * k, 0.012, 0.24 * k);
      for (let i = 0; i < 7; i++) {
        const X = (-0.14 + i * 0.046) * k,
          h = (0.07 + Math.sin(i * 0.7) * 0.03) * k;
        block(BALSA, X, y + 0.012, -0.08 * k, 0.006, h, 0.006);
        block(BALSA, X, y + 0.012, 0.08 * k, 0.006, h * 0.8, 0.006);
        b.bar(BALSA, X, y + 0.014 + h, -0.09 * k, X, y + 0.014 + h * 0.8, 0.09 * k, 0.006);
      }
    });
  K.print = (x, z, y = TOP) =>
    at(x, z, rr(3), () => {
      b.surface('plastic').cyl('#f3f3f0', 0, y, 0, 0.08, 0.002, 0.08, 12);
      const [X, Q] = W(0, 0),
        r0 = rr(0.026, 0.036),
        k = rr(3, 7),
        n = LOW ? 12 : 34,
        m = LOW ? 8 : 15;
      b.b.sheet(
        '#fafaf8',
        Build.at(X, y, Q),
        n,
        m,
        (u, v, o) => {
          const t = u * PI * 2 + v * 1.4,
            r = r0 * (1 + 0.16 * Math.cos(t * Math.round(k)) * (1 - v * 0.5)) * (1 - 0.35 * v + 0.25 * Math.sin(v * 7));
          o.set(Math.cos(t) * r, v * 0.13, Math.sin(t) * r);
        },
        { loop: true, both: true },
      );
      b.surface();
    });
  K.context = K.site;
  // around the desk
  K.slippers = (x, z, ry = 0) =>
    at(x, z, ry, () => {
      const p = P.slipper(pick(['#3e6fa8', '#d9674a', '#2b2d30', '#e7b1bd']));
      for (const i of [-1, 1]) b.put(p, i * 0.065, 0.002, i * 0.03, i * 0.12);
    });
  K.bag = (x, z, ry = 0) => {
    b.put(P.bag(pick(['#2c3036', '#5a6b4a', '#8b3f36', '#31507a', '#c9b48c'])), x, 0.002, z, ry);
    shade(x, z, 0.35, 0.3);
  };
  K.bin = (x, z, full = 1) => {
    b.put(P.bin(), x, 0, z);
    b.cyl('#1c1d1f', x, 0.3, z, 0.17, 0.004, 0.17, 10);
    if (full) {
      for (let i = 0; i < 8; i++)
        b.box(
          pick([...GREY, WHITE, BROWN, FOAM]),
          x + rr(-0.1, 0.1),
          0.26,
          z + rr(-0.1, 0.1),
          rr(0.06, 0.18),
          rr(0.14, 0.34),
          0.006,
          rr(3),
          rr(-0.4, 0.4),
          rr(-0.35, 0.35),
          -1,
        );
      for (let i = 0; i < 3; i++) b.put(P.ball('#f6f4ec', i + 2), x + rr(-0.09, 0.09), 0.37 + rr(0.04), z + rr(-0.09, 0.09), rr(6));
    }
    K.bins.push([...W(x, z), full]);
    shade(x, z, 0.4, 0.4);
  };
  K.wire = (pts, c = '#26282b') =>
    b
      .surface('plastic')
      .tube(
        c,
        pts.map(([x, z], i) => [x, 0.0065 + (i % 2) * 0.0005, z]),
        0.0055,
        { seg: -6, steps: LOW ? pts.length : pts.length * 4 },
      )
      .surface();
  K.strip = (x, z, ry = 0) =>
    at(x, z, ry, () => {
      b.surface('plastic').rbox('#f1f0ec', 0, 0, 0, 0.4, 0.038, 0.058, 0.008);
      for (let i = 0; i < 4; i++)
        if (rr() < 0.75) {
          b.rbox(pick(['#26282b', '#eee']), -0.14 + i * 0.09, 0.037, 0, 0.042, 0.036, 0.04, 0.007);
          b.tube(
            '#26282b',
            [
              [-0.14 + i * 0.09, 0.066, 0],
              [-0.14 + i * 0.09, 0.085, 0.04],
              [-0.15 + i * 0.1, 0.03, 0.1],
              [-0.16 + i * 0.11, 0.006, 0.2],
            ],
            0.0032,
            { seg: 4, steps: LOW ? 4 : 9 },
          );
        } else b.box('#d3d0c8', -0.14 + i * 0.09, 0.038, 0, 0.03, 0.0008, 0.03);
      b.surface();
      g.box('#ff5a3c', 0.18, 0.038, 0, 0.012, 0.004, 0.012);
    });
  K.blanket = (x, z, r, c) =>
    at(x, z, r, () => {
      const [X, Q] = W(0, 0.285);
      b.surface('fabric').b.towel(c, X, 0.945, Q, 0.52, 0.42, 0.5, { ry: F.r + PI, r: 0.026, amp: 0.02 });
      b.surface();
    });
  K.jacket = (x, z, r, c) =>
    at(x, z, r, () => {
      const [X, Q] = W(0, 0.285);
      b.surface('fabric').b.towel(c, X, 0.945, Q, 0.44, 0.2, 0.46, { ry: F.r + PI, r: 0.03, amp: 0.014 });
      for (const s of [-1, 1])
        b.tube(
          c,
          [
            [s * 0.2, 0.93, 0.29],
            [s * 0.26, 0.86, 0.32],
            [s * 0.255, 0.66, 0.34],
            [s * 0.235, 0.46, 0.33],
          ],
          (t) => 0.045 - 0.012 * t,
          { seg: -10, steps: LOW ? 4 : 10 },
        );
      b.tube(
        c,
        [
          [-0.09, 0.955, 0.262],
          [0, 0.985, 0.275],
          [0.09, 0.955, 0.262],
          [0.07, 0.94, 0.31],
          [-0.07, 0.94, 0.31],
        ],
        0.022,
        { closed: true, seg: -8, steps: LOW ? 8 : 18 },
      ).surface();
    });
  K.box = (x, z, w = 0.45, h = 0.32, d = 0.34, ry = 0, fill = 1) =>
    at(x, z, ry, () => {
      const t = 0.006,
        c = '#b88f5e';
      b.surface('paper').box(c, 0, 0, 0, w, 0.006, d);
      for (const i of [-1, 1]) {
        b.box(c, i * (w / 2 - t / 2), 0, 0, t, h, d);
        b.box(c, 0, 0, i * (d / 2 - t / 2), w - t * 2, h, t);
        b.box('#c79d6b', 0, h - 0.055, i * (d / 2 + 0.052), w - 0.01, t, 0.13, 0, i * 0.72);
        b.box('#c79d6b', i * (w / 2 + 0.045), h - 0.075, 0, 0.13, t, d - 0.01, 0, 0, -i * 0.9);
      }
      b.box('#d9c08e', 0, h * 0.35, d / 2, 0.05, h * 0.65, 0.0012);
      b.box('#4c3a26', 0, h * 0.45, 0, w - 0.02, 0.002, d - 0.02);
      if (fill)
        for (let i = 0; i < 9; i++)
          b.box(
            pick([BALSA, WOOD, WHITE, FOAM, GREY[0]]),
            rr(-w, w) * 0.33,
            0.1,
            rr(-d, d) * 0.28,
            rr(0.01, 0.09),
            rr(0.25, 0.5),
            0.008,
            rr(3),
            rr(-0.25, 0.25),
            rr(-0.25, 0.25),
            -1,
          );
      b.surface();
      shade(0, 0, w, d);
    });
  K.shelf = (w = 1.8, h = 2.1, d = 0.45, cells = 3, back = true) => {
    const c = '#e6e4de';
    for (const i of [-1, 1]) b.box(c, (i * w) / 2, 0, 0, 0.03, h, d);
    if (back) b.box('#cfccc4', 0, 0, -d / 2, w, h, 0.02);
    const n = 5;
    for (let j = 0; j < n; j++) {
      const y = 0.06 + (j * (h - 0.09)) / (n - 1);
      b.box(c, 0, y, 0, w, 0.028, d, 0, 0, 0, -1);
      if (j === n - 1 && h > 1.7) break;
      for (let i = 0; i < cells; i++) {
        const x = -w / 2 + ((i + 0.5) * w) / cells,
          t = y + 0.03,
          k = rr();
        if (k < 0.2) K.site(x, 0, 0.36, rr(0.3), t);
        else if (k < 0.38) K.tower(x, 0, rr(-0.3, 0.3), t, 0.85, 4);
        else if (k < 0.5) K.pavilion(x, 0, rr(-0.4, 0.4), t, 1.1);
        else if (k < 0.64) {
          for (let m = 0; m < 3; m++) K.mass(x - 0.15 + m * 0.15, 0, m + i, t, pick([FOAM, WHITE, BALSA]));
        } else if (k < 0.8) K.stack(x, 0, 0.42, 0.34, 7, 0, t);
        else if (k < 0.92) {
          b.box('#b88f5e', x, t, 0, 0.36, 0.24, 0.3, rr(-0.1, 0.1));
          b.box('#e9e4d6', x, t + 0.08, 0.152, 0.12, 0.07, 0.004);
        }
      }
    }
    shade(0, 0, w, d);
  };
  /** n columns, two high. real = [from, to): these columns are hollow, their doors come from studio_hands.js. */
  K.lockers = (n, hh = 0.92, real = [0, 0]) => {
    const w = 0.4,
      d = 0.5,
      c = '#4a4e52',
      H2 = hh * 2 + 0.09,
      own = (i) => i >= real[0] && i < real[1],
      k2 = '#c9ccca';
    b.surface('metal').box(c, (n * w) / 2, 0, -d / 2 + 0.006, n * w, H2, 0.012);
    for (const y of [0.045, 0.99, H2 - 0.012]) b.box(y < 0.1 ? c : k2, (n * w) / 2, y, 0, n * w, 0.014, d - 0.03);
    b.box('#2b2e31', (n * w) / 2, 0, 0.0, n * w, 0.046, d - 0.06);
    for (let i = 0; i <= n; i++) b.box(k2, i * w + (i ? (i === n ? -0.006 : 0) : 0.006), 0.045, 0, 0.012, H2 - 0.045, d - 0.02);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 2; j++) {
        if (own(i)) continue;
        const k = (i * 7 + j * 5) % 9,
          y = 0.08 + j * (hh + 0.004);
        b.rbox(k === 2 ? '#a9c23a' : k === 6 ? '#7c5d78' : '#d6d5cf', (i + 0.5) * w, y, d / 2, w - 0.012, hh - 0.012, 0.02, 0.005);
        K.handle(i * w, y, d / 2 + 0.01, w, hh);
        if (rr() < 0.55)
          rr() < 0.5
            ? a.quad(
                pick([A.s0, A.s2, A.s3, A.photo]),
                (i + 0.45) * w + rr(-0.04, 0.04),
                y + rr(0.5, 0.66),
                d / 2 + 0.0115,
                0.16,
                0.115,
                0,
                0,
                rr(-0.12, 0.12),
              )
            : b.box(
                pick(['#f0c93a', '#e78fa5', '#8fc4dd', '#fff']),
                (i + 0.45) * w,
                y + rr(0.48, 0.66),
                d / 2 + 0.01,
                0.075,
                0.075,
                0.003,
                0,
                0,
                rr(-0.2, 0.2),
              );
      }
    b.surface();
    for (let i = 0; i < n * 0.7; i++) {
      const x = rr(0.2, n * w - 0.2),
        y = H2;
      rr() < 0.5
        ? K.roll(x - 0.4 < 0 ? 0.4 : Math.min(x, n * w - 0.42), y, 0, 0.8, 0.1, pick(['#efe8cb', '#c79d6b', WHITE]), 0.04)
        : K.stack(x, 0, 0.5, 0.36, 4, 0, y);
    }
    shade((n * w) / 2, 0, n * w, d);
  };
  K.handle = (x, y, z, w, hh) => {
    b.surface('plastic').rbox('#2e3134', x + w * 0.86, y + 0.4, z, 0.026, 0.1, 0.012, 0.004);
    for (let i = 0; i < 5; i++) b.box('#8d9092', x + w * 0.4, y + hh - 0.16 + i * 0.018, z + 0.0002, w * 0.45, 0.006, 0.0012, 0, 0, 0, -1);
    b.surface();
  };
  /** Pin-up board on wheels, both sides used. fr, bk: lists of [region, x, y, w, h]. */
  K.board = (w, h, fr, bk, c = '#c9c7c0', y0 = 0.62) => {
    b.box(c, 0, y0, 0, w, h, 0.045, 0, 0, 0, -1);
    for (const i of [-1, 1]) {
      const x = i * (w / 2 + 0.02);
      b.box('#9ea1a3', x, 0.08, 0, 0.04, y0 + h, 0.05);
      b.box('#9ea1a3', x, 0.08, 0, 0.045, 0.04, 0.6);
      for (const j of [-1, 1]) b.cyl('#222', x, 0, j * 0.27, 0.035, 0.08, 0.035, 6);
    }
    b.box('#9ea1a3', 0, y0 + h, 0, w + 0.08, 0.03, 0.05);
    K.pins(fr, 0.025, 0, y0);
    K.pins(bk, -0.025, PI, y0);
    shade(0, 0, w, 0.5);
  };
  /** Pin-up board on castors as ONE mesh of its own: frame and drawings share a sheet. fr, bk: lists of [region of C, x, y, w, h]. mat needs vertex colours. */
  K.rolling = (w, h, fr, bk, mat, { c = '#cfccc4', y0 = 0.62, white } = {}) => {
    const o = { ...F };
    Object.assign(F, { x: 0, z: 0, r: 0, c: 1, s: 0 });
    const f = new Build(),
      q = new G(1),
      m = '#aeb1b3';
    f.surface('fabric').rbox(c, 0, y0, 0, w, h, 0.036, 0.007).surface('metal');
    for (const i of [-1, 1]) {
      const x = i * (w / 2 + 0.018);
      f.rbox(m, x, 0.085, 0, 0.034, y0 + h - 0.06, 0.044, 0.008).rbox(m, x, 0.075, 0, 0.04, 0.036, 0.62, 0.01);
      for (const j of [-1, 1])
        f.surface('plastic')
          .cyl('#1b1d1f', x, 0.034 - 0.011, j * 0.27, 0.034, 0.022, 0.034, 14, 0, 0, PI / 2)
          .box('#55595c', x, 0.04, j * 0.27, 0.034, 0.04, 0.03)
          .surface('metal');
    }
    f.rbox(m, 0, y0 + h, 0, w + 0.07, 0.03, 0.044, 0.009).rbox(m, 0, y0 - 0.03, 0, w + 0.04, 0.03, 0.04, 0.008);
    if (white) f.rbox(m, 0, y0 - 0.005, 0.055, w * 0.7, 0.012, 0.085, 0.004);
    f.surface('plastic');
    for (const [l, s] of [
      [fr, 1],
      [bk, -1],
    ])
      for (const [R, x, y, a2, b2, t = rr(-0.014, 0.014)] of l ?? []) {
        q.quad(C[R], x * s, y0 + y, s * 0.0205, a2, b2, s > 0 ? 0 : PI, 0, t);
        for (const i of [-1, 1])
          f.ball(
            pick(['#d8352a', '#2b62a8', '#eee', '#e8b325']),
            x * s + i * (a2 / 2 - 0.02),
            y0 + y + b2 / 2 - 0.018,
            s * 0.028,
            [0.0075, 0.0075, 0.006],
            6,
          );
      }
    Object.assign(F, o);
    const A1 = f.geo(),
      B1 = q.geo(),
      g2 = new T.BufferGeometry(),
      n = A1.attributes.position.count,
      k = B1.attributes.position.count,
      U2 = new Float32Array((n + k) * 2);
    for (let i = 0; i < n; i++) {
      U2[i * 2] = (C.blank[0] + 10) / 1024;
      U2[i * 2 + 1] = 1 - (C.blank[1] + 10) / 1024;
    }
    if (k) U2.set(B1.attributes.uv.array, n * 2);
    for (const e of ['position', 'normal', 'color']) {
      const v = new Float32Array((n + k) * 3);
      v.set(A1.attributes[e].array);
      if (k) v.set(B1.attributes[e].array, n * 3);
      g2.setAttribute(e, new T.BufferAttribute(v, 3));
    }
    g2.setAttribute('uv', new T.BufferAttribute(U2, 2));
    const I = [...A1.index.array];
    if (k) for (const i of B1.index.array) I.push(i + n);
    g2.setIndex(I);
    g2.computeBoundingSphere();
    const M2 = new T.Mesh(g2, mat);
    M2.castShadow = M2.receiveShadow = true;
    return M2;
  };
  K.pins = (l, z = 0.02, ry = 0, y0 = 0) => {
    for (const [R, x, y, w, h, t = rr(-0.012, 0.012)] of l ?? []) {
      const X = ry ? -x : x,
        zz = z + Math.sign(z || 1) * 0.004,
        own = !R.b && C[R] ? C[R] : null,
        tall = h > w,
        v = own ?? (!R.b && rr() < 0.6 && w > 0.3 ? C[(tall ? 'p' : 'l') + (K.next[tall ? 1 : 0]++ % 12)] : null);
      (R.b ? q : v ? c : a).quad(R.b ? B[R.b] : (v ?? A[R]), X, y0 + y, zz, w, h, ry, 0, t);
      b.surface('plastic');
      for (const i of [-1, 1]) {
        const k = pick(['#d8352a', '#2b62a8', '#eee', '#e8b325']),
          s = Math.sign(z || 1);
        b.ball(k, X + i * (w / 2 - 0.02), y0 + y + h / 2 - 0.018, z + s * 0.012, 0.0075, 0.0075, 0.006, 0, 6, 4);
      }
      b.surface();
    }
  };
  K.next = [0, 0];
  K.stool = (x, z, c = '#d8d5cc') => {
    K.stools.push([...W(x, z), F.r, c, F.off]);
    shade(x, z, 0.36, 0.36);
  };
  K.plinth = (x, z, h = 0.95, w = 0.45, c = '#f1efe9') => {
    b.surface('plaster')
      .box(c, x, 0.03, z, w, h - 0.03, w)
      .box('#8f8d87', x, 0, z, w - 0.05, 0.03, w - 0.05)
      .surface();
    shade(x, z, w, w);
  };
  K.pot = (x, z, r = 0.2, h = 0.38, c = '#e4e1d9') => {
    const [X, Q] = W(x, z);
    b.surface('concrete').b.lathe(
      c,
      [
        [0, 0],
        [r * 0.76, 0],
        [r * 0.8, 0.012],
        [r, h - 0.03],
        [r * 1.03, h - 0.02],
        [r * 1.03, h],
        [r * 0.94, h],
        [r * 0.9, h - 0.05],
      ],
      X,
      0,
      Q,
    );
    b.surface().cyl('#4a3a2b', x, h - 0.055, z, r * 0.92, 0.006, r * 0.92, 10);
    shade(x, z, r * 2, r * 2);
  };
  // ---- the desks. person sits at +z, faces -z. th = theme, o = extras
  K.desk = (th, o = {}) => {
    const Z = b.zone(0);
    at(0, -0.375, 0, () => K.table(1.5, 0.75));
    b.box('#8f9294', 0, 0.38, -0.73, 1.4, 0.3, 0.015);
    b.zone(Z);
    const S = o.s ?? pick([B.v0, B.v1, B.v2, B.v3, B.v5]);
    const cup = (x, z) => pick([K.noodle, K.kopi, K.boba, K.mug, K.bottle])(x, z);
    if (th === 'model') {
      K.mat(-0.05, -0.3, 0.62, 0.44);
      K.ruler(rr(-0.2, 0.1), -0.34, 0.6, rr(-0.5, 0.2));
      K.knife(0.12, -0.22, rr(-1, 1));
      K.blades(0.22, -0.42);
      K.glue(0.42, -0.5);
      K.super(0.36, -0.55);
      K.scraps(-0.05, -0.28, 0.22, 9, TOP + 0.005);
      K.stack(-0.54, -0.55, 0.34, 0.3, 5, 0.1);
      for (let i = 0; i < 5; i++) K.mass(-0.38 + i * 0.14, -0.66, i + (o.k ?? 0));
      K.tower(0.58, -0.3, 0.2, TOP, 1, o.n ?? 4);
      cup(-0.62, -0.18);
    }
    if (th === 'digital') {
      K.monitor(-0.18, -0.56, 0.12, S, 0.62);
      K.laptop(0.42, -0.42, -0.35, pick([B.v2, B.v5, B.phone, B.tv]));
      K.keys(-0.2, -0.2, 0.05);
      K.phones(0.6, -0.16);
      cup(-0.62, -0.3);
      cup(-0.58, -0.5);
      if (rr() < 0.6) K.paper(A.s1, 0.2, -0.13, 0.297, 0.21, 0.2);
      K.plushie(0.68, -0.62);
    }
    if (th === 'print') {
      K.laptop(-0.3, -0.45, 0.25, S);
      K.paper(A.s1, 0.18, -0.32, 0.42, 0.297, 0.12);
      K.paper(A.plan, 0.42, -0.42, 0.42, 0.297, -0.25);
      K.paper(A.s0, 0.3, -0.16, 0.297, 0.21, -0.1);
      K.roll(0.3, TOP, -0.66, 0.6, 0.05);
      q.quad(B.trace, -0.05, TOP + 0.012, -0.16, 0.38, 0.24, 0.3, H);
      K.pens(0.02, -0.62);
      b.box('#d8352a', 0.12, TOP + 0.01, -0.26, 0.13, 0.009, 0.009, 0.6);
      cup(-0.64, -0.2);
      K.lamp(-0.64, -0.62, 0.2);
    }
    if (th === 'site') {
      K.site(0.1, -0.38, 0.6, 0.06, TOP, o.hero);
      K.glue(-0.32, -0.62);
      K.can(-0.42, -0.64);
      K.knife(-0.35, -0.2, 0.5);
      K.mat(-0.5, -0.28, 0.36, 0.28, 0.1);
      K.scraps(-0.5, -0.28, 0.12, 6);
      cup(-0.65, -0.58);
      K.tower(0.58, -0.6, 0, TOP, 0.7, 3);
    }
    if (th === 'foam') {
      for (let i = 0; i < 4; i++) b.box(FOAM, -0.5 + i * 0.03, TOP + i * 0.05, -0.5, 0.36, 0.05, 0.36, i * 0.12);
      if (!o.bare)
        for (let i = 0; i < 9; i++)
          K.mass(-0.14 + (i % 5) * 0.15, -0.62 + Math.floor(i / 5) * 0.17, i, TOP, i === 7 ? '#e07a4a' : FOAM, 1.15);
      K.mat(0.2, -0.22, 0.45, 0.3, -0.08);
      K.scraps(0.2, -0.2, 0.18, 8);
      K.ruler(0.25, -0.18, 0.34, 0.2);
      for (let i = 0; i < 14; i++) b.box('#b9dcec', rr(-0.6, 0.6), TOP, rr(-0.35, -0.04), 0.012, 0.01, 0.012, rr(3));
      K.bottle(0.65, -0.6);
    }
    if (th === 'neat') {
      K.laptop(0, -0.4, 0, S);
      b.box('#efe9dd', -0.42, TOP, -0.4, 0.21, 0.02, 0.297, 0.04);
      b.box('#2d5a4c', -0.42, TOP + 0.02, -0.4, 0.15, 0.018, 0.21, 0.04);
      K.pens(0.55, -0.58);
      K.bottle(0.42, -0.58);
      K.pavilion(0.5, -0.28, 0, TOP, 0.8);
      b.cyl('#c96b4a', -0.6, TOP, -0.62, 0.04, 0.07, 0.05, 7);
      b.ball('#6f9a5c', -0.6, TOP + 0.11, -0.62, 0.06, 0.055, 0.06, 0, 6, 4);
    }
    if (th === 'print3d') {
      for (let i = 0; i < 5; i++) K.print(-0.5 + i * 0.2, -0.6 + (i % 2) * 0.12);
      K.laptop(-0.1, -0.3, 0.15, B.v0);
      K.pens(0.6, -0.6);
      b.cyl('#e8e8e4', 0.52, TOP, -0.28, 0.1, 0.07, 0.1, 10);
      b.cyl('#d9462f', 0.52, TOP + 0.012, -0.28, 0.085, 0.046, 0.085, 10, 0);
      cup(-0.6, -0.25);
    }
    if (th === 'gone') {
      K.stack(-0.3, -0.4, 0.6, 0.45, 9, 0.05);
      K.stack(0.4, -0.45, 0.42, 0.3, 5, 0.2, TOP, BROWN);
      if (!o.bare) {
        K.noodle(0.1, -0.3);
        K.noodle(0.18, -0.36);
        K.noodle(0.12, -0.45);
        K.kopi(0.24, -0.25);
      }
      K.paper(A.s1, 0.42, -0.2, 0.297, 0.21, 0.4);
      K.roll(-0.1, TOP + 0.075, -0.6, 0.8, 0.04);
    }
    const u = rr();
    if (u < 0.4) K.bag(rr(-0.55, -0.3), -0.35, rr(1));
    else if (u < 0.65) K.box(-0.42, -0.45, 0.4, 0.28, 0.3, 0.1);
    else if (u < 0.85)
      for (let i = 0; i < 4; i++)
        K.roll(-0.3, 0.02 + (i > 2 ? 0.07 : 0), -0.6 + (i % 3) * 0.09, 0.9, rr(-0.05, 0.05), pick(['#efe8cb', WHITE, '#c79d6b']), 0.038);
    if (o.slip ?? rr() < 0.35) K.slippers(rr(0.15, 0.5), rr(-0.35, -0.1), rr(-0.5, 0.5));
    const r = o.sit ? 0 : o.stand ? 0.9 : rr(-0.7, 0.7),
      cz = o.sit ? 0.3 : o.stand ? 0.62 : rr(0.22, 0.5);
    if (o.stand) {
      K.chair(0.55, 0.45, r);
      return;
    }
    const jk = !o.sit && !o.blanket && rr() < 0.3;
    F.off = !!(o.sit || o.blanket || jk);
    K.chair(0, cz, r);
    F.off = false;
    if (o.blanket) K.blanket(0, cz, r, o.blanket);
    else if (jk) K.jacket(0, cz, r, pick(['#4a5f86', '#9a4438', '#4d6b57', '#2b2e33', '#c9a24a', '#8f7fa5', '#d9d3c5']));
  };
  return K;
}
