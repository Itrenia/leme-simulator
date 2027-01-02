// Shapes for the school: everything is written in its own frame (u, v) and put into the world at the end.
import { Build, painted, clamp } from '../../engine/kit.js';
import { W, H, A, X0, CA, SA } from './dhs_plan.js';
export function createKit(ctx, T) {
  const PI = Math.PI,
    MAT = new T.Matrix4().makeRotationY(A).setPosition(X0, 0, 0),
    low = ctx.low,
    V = (x, y, z) => new T.Vector3(x, y, z),
    far = (g) => {
      g.applyMatrix4(MAT);
      return g;
    };
  const K = { PI, low, V, W, H, far, MAT, mats: {}, sets: [] };
  K.mats.wall = painted({ roughness: 0.82 }, 0.28);
  K.mats.shiny = painted({ roughness: 0.3 }, 0.05);
  K.mats.metal = painted({ roughness: 0.34, metalness: 0.8 }, 0.1);
  K.mats.glass = new T.MeshPhysicalMaterial({
    color: '#93b4bd',
    roughness: 0.06,
    metalness: 0,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
    side: T.DoubleSide,
  });
  K.mats.glow = new T.MeshBasicMaterial({ color: '#fff4dc' });
  /** A finished Build into the world, or into a room. */
  K.put = (b, mat = K.mats.wall, to = ctx.scene, shadow = true) => {
    const m = b.mesh(mat, shadow);
    far(m.geometry);
    to.add(m);
    return m;
  };
  /** Any mesh made round 0,0,0: set down at u, y, v, turned by h. */
  K.set = (m, u, y, v, h = 0, to = ctx.scene) => {
    const [x, z] = W(u, v);
    m.position.set(x, y, z);
    m.rotation.y = H(h);
    to?.add(m);
    return m;
  };
  // ---- things in the way
  const w4 = (p) => p.map((q) => W(...q));
  K.solid = (p, y0, y1, cam = true) => ctx.solid(w4(p), y0, y1, cam);
  K.box = (u0, u1, v0, v1, y0 = 0, y1 = 3, cam = false) =>
    K.solid(
      [
        [u0, v0],
        [u1, v0],
        [u1, v1],
        [u0, v1],
      ],
      y0,
      y1,
      cam,
    );
  K.disc = (u, v, r, y0 = 0, y1 = 3, cam = false) => ctx.disc(...W(u, v), r, y0, y1, cam);
  K.wall = (a, b, t = 0.2, y0 = 0, y1 = 3, cam = true) => ctx.wall(...W(...a), ...W(...b), t, y0, y1, cam);
  K.floor = (p, y, o) => ctx.floor(w4(p), y, o);
  K.rect = (u0, u1, v0, v1, y, o) =>
    K.floor(
      [
        [u0, v0],
        [u1, v0],
        [u1, v1],
        [u0, v1],
      ],
      y,
      o,
    );
  K.ramp = (a, b, w) => {
    const p = W(a[0], a[2]),
      q = W(b[0], b[2]);
    ctx.ramp([p[0], a[1], p[1]], [q[0], b[1], q[1]], w);
  };
  K.at = (u, y, v) => {
    const [x, z] = W(u, v);
    return [x, y, z];
  };
  K.lamp = (u, y, v, p, r, c, d) => ctx.lamp(...K.at(u, y, v), p, r, c, d);
  K.spot = (o) => ctx.spot({ ...o, at: K.at(...o.at) });
  K.person = (o) => ctx.person({ ...o, at: K.at(...o.at), h: H(o.h ?? 0), ...(o.path ? { path: o.path.map((q) => W(...q)) } : {}) });
  K.seat = (u, y, v, h, o = {}) => ctx.seat({ at: K.at(u, y, v), h: H(h), height: 0.45, kind: 'bench', ...o });
  K.room = (u, y, v, near = 45, dy = 7) => {
    const g = new T.Group(),
      [x, z] = W(u, v);
    ctx.room(g, x, y, z, near, dy);
    return g;
  };
  // ---- flat things
  K.flat = (b, color, p, y, holes = [], up = true) => {
    const all = [...p, ...holes.flat()],
      v2 = (a) => a.map((q) => new T.Vector2(q[0], q[1])),
      F = T.ShapeUtils.triangulateShape(v2(p), holes.map(v2)),
      g = new T.BufferGeometry(),
      P = [],
      I = [];
    for (const q of all) P.push(q[0], y, q[1]);
    for (const [i, j, k] of F) {
      const a = all[i],
        c = all[j],
        d = all[k],
        ny = (c[1] - a[1]) * (d[0] - a[0]) - (c[0] - a[0]) * (d[1] - a[1]);
      if (ny > 0 === up) I.push(i, j, k);
      else I.push(i, k, j);
    }
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute(
      'normal',
      new T.Float32BufferAttribute(
        all.flatMap(() => [0, up ? 1 : -1, 0]),
        3,
      ),
    );
    g.setIndex(I);
    b.raw(g, color, new T.Matrix4());
    return b;
  };
  /** A band of width w along points: roads, paths, lines. */
  K.band = (b, color, p, w, y, smooth = 0) => {
    let q = p;
    if (smooth) {
      const c = new T.CatmullRomCurve3(
          p.map((k) => V(k[0], 0, k[1])),
          false,
          'centripetal',
        ),
        n = Math.ceil(c.getLength() / smooth);
      q = c.getSpacedPoints(n).map((k) => [k.x, k.z]);
    }
    const l = [],
      r = [];
    q.forEach((k, i) => {
      const a = q[Math.max(0, i - 1)],
        c = q[Math.min(q.length - 1, i + 1)],
        d = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1,
        nx = -(c[1] - a[1]) / d,
        nz = (c[0] - a[0]) / d;
      l.push([k[0] + (nx * w) / 2, k[1] + (nz * w) / 2]);
      r.push([k[0] - (nx * w) / 2, k[1] - (nz * w) / 2]);
    });
    const g = new T.BufferGeometry(),
      P = [],
      I = [];
    for (let i = 0; i < q.length; i++) {
      P.push(l[i][0], y, l[i][1], r[i][0], y, r[i][1]);
      if (i) {
        const k = i * 2;
        I.push(k - 2, k, k - 1, k - 1, k, k + 1);
      }
    }
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute(
      'normal',
      new T.Float32BufferAttribute(
        q.flatMap(() => [0, 1, 0, 0, 1, 0]),
        3,
      ),
    );
    const A0 = [P[I[0] * 3], P[I[0] * 3 + 2]],
      B0 = [P[I[1] * 3], P[I[1] * 3 + 2]],
      C0 = [P[I[2] * 3], P[I[2] * 3 + 2]];
    if ((B0[1] - A0[1]) * (C0[0] - A0[0]) - (B0[0] - A0[0]) * (C0[1] - A0[1]) < 0)
      for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]];
    g.setIndex(I);
    b.raw(g, color, new T.Matrix4());
    return q;
  };
  /** Bent wall between angles t0 and t1 round the courtyard: radius r, thickness d outwards, from y to y + h. */
  K.bow = (b, color, r, d, y, h, t0, t1, n = Math.max(2, Math.ceil(Math.abs(t1 - t0) * (low ? 7 : 15)))) => {
    const I = [],
      P = [],
      N = [],
      put = (a, k, yy, nx, ny, nz) => {
        P.push(Math.cos(a) * k, yy, Math.sin(a) * k);
        N.push(nx, ny, nz);
        return P.length / 3 - 1;
      },
      quad = (a, c, e, f) => I.push(a, c, e, a, e, f);
    let last = null;
    for (let i = 0; i <= n; i++) {
      const a = t0 + ((t1 - t0) * i) / n,
        c = Math.cos(a),
        s = Math.sin(a),
        q = [
          put(a, r, y, -c, 0, -s),
          put(a, r, y + h, -c, 0, -s),
          put(a, r + d, y, c, 0, s),
          put(a, r + d, y + h, c, 0, s),
          put(a, r, y + h, 0, 1, 0),
          put(a, r + d, y + h, 0, 1, 0),
          put(a, r, y, 0, -1, 0),
          put(a, r + d, y, 0, -1, 0),
        ];
      if (last) {
        quad(last[0], q[0], q[1], last[1]);
        quad(q[2], last[2], last[3], q[3]);
        quad(last[4], q[4], q[5], last[5]);
        quad(q[6], last[6], last[7], q[7]);
      }
      last = q;
    }
    for (const [a, s] of [
      [t0, 1],
      [t1, -1],
    ]) {
      const nx = Math.sin(a) * s,
        nz = -Math.cos(a) * s,
        q = [put(a, r, y, nx, 0, nz), put(a, r + d, y, nx, 0, nz), put(a, r + d, y + h, nx, 0, nz), put(a, r, y + h, nx, 0, nz)];
      s > 0 ? quad(q[0], q[3], q[2], q[1]) : quad(q[0], q[1], q[2], q[3]);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
    g.setIndex(I);
    b.raw(g, color, new T.Matrix4());
    return b;
  };
  /** Walks round an outline: f(u, v, ry, out, length, i) for each side; out = direction outwards [x, z]. */
  K.sides = (p, f) => {
    let ar = 0;
    p.forEach((q, i) => {
      const r = p[(i + 1) % p.length];
      ar += q[0] * r[1] - r[0] * q[1];
    });
    const s = ar > 0 ? 1 : -1;
    p.forEach((q, i) => {
      const r = p[(i + 1) % p.length],
        dx = r[0] - q[0],
        dz = r[1] - q[1],
        l = Math.hypot(dx, dz);
      if (l < 0.05) return;
      f([(q[0] + r[0]) / 2, (q[1] + r[1]) / 2], Math.atan2(-dz, dx), [(dz / l) * s, (-dx / l) * s], l, i, [dx / l, dz / l], q);
    });
  };
  /** A school block: storeys with open corridors or window bands, columns, sun shades, a flat roof with a slate rim.
      o: y (start), floors, fh, wall, band (parapet), post, glass, kind(i, out, l) -> 'walk' | 'window' | 'blank', rim: slate rim or not */
  K.block = (b, p, o) => {
    const {
        y: y0 = 0,
        floors: n,
        fh = 3.9,
        wall = '#eceae3',
        band = '#f5f4ef',
        post = '#f0eee8',
        glass = '#2c3d49',
        accent = '#3c94c4',
        kind = () => 'window',
        rim = true,
        holes = [],
        bay = 4,
      } = o,
      top = y0 + n * fh;
    K.flat(b, '#8d9496', p, top, holes);
    K.flat(b, '#b9b6ae', p, y0 + (y0 ? 0 : 0.01), holes, false);
    const side = (m, ry, out, l, i, dir) => {
      const k = l < 1.6 ? 'blank' : kind(i, out, l, m),
        at = (a, d) => [m[0] + dir[0] * a + out[0] * d, m[1] + dir[1] * a + out[1] * d],
        N = Math.max(1, Math.round(l / bay)),
        w = l / N,
        bx = (...q) => bx0(...q),
        bx0 = (c, a, y, d, ww, h, dd, bev = 0) => {
          const q = at(a, d);
          b.box(c, q[0], y, q[1], ww, h, dd, ry, 0, 0, bev);
        };
      for (let f = 0; f < n; f++) {
        const y = y0 + f * fh;
        let segs = [[-l / 2, l / 2]];
        if (!f && o.gate && Math.abs(out[1]) > 0.7) {
          const g = o.gate.map((u) => (u - m[0]) / dir[0]).sort((p, q) => p - q);
          if (g[0] > -l / 2 && g[1] < l / 2) {
            segs = [
              [-l / 2, g[0]],
              [g[1], l / 2],
            ];
            bx(band, (g[0] + g[1]) / 2, y + fh - 0.75, 0.05, g[1] - g[0] + 0.5, 0.75, 0.3);
            for (const q of g) bx(post, q, y, -0.6, 0.3, fh, 1.6);
          }
        }
        for (const [s0, s1] of segs) {
          const c0 = (s0 + s1) / 2,
            l = s1 - s0,
            N = Math.max(1, Math.round(l / bay)),
            w = l / N,
            bx = (c, a, ...q) => bx0(c, a + c0, ...q);
          if (k === 'blank') {
            bx(wall, 0, y, -0.1, l, fh, 0.2);
            bx(band, 0, y + fh - 0.16, 0.03, l, 0.12, 0.1);
            continue;
          }
          if (k === 'walk') {
            bx(band, 0, y - (f || y0 ? 0.32 : 0), 0.02, l, f || y0 ? 1.42 : 0.02, 0.16);
            if (f) bx(accent, 0, y + 0.12, 0.115, l - 0.3, 0.72, 0.04);
            bx('#8c9aa0', 0, y + (f ? 1.16 : 0.02), 0.02, l, 0.05, 0.06);
            bx('#cfccc2', 0, y + 0.01, -1.2, l, 0.03, 2.4);
            for (let j = 0; j < N; j++) {
              const a = (j + 0.5) * w - l / 2;
              if (o.skip?.(f, at(a + c0, -2.45))) continue;
              bx(wall, a, y, -2.45, w + 0.01, fh, 0.12);
              bx(glass, a + w * 0.12, y + 1.15, -2.37, w * 0.56, 1.35, 0.05);
              if (!low) for (let q = 1; q < 6; q++) bx('#c4c9c8', a + w * 0.12, y + 1.15 + q * 0.225, -2.33, w * 0.54, 0.02, 0.03);
              if (j % 2 === 0) {
                bx(j % 4 ? '#6a8fa6' : '#a9473f', a - w * 0.33, y + (f ? 0.02 : 0), -2.36, 0.95, 2.15, 0.06);
                bx('#e9e6dd', a - w * 0.33, y + 2.35, -2.36, 0.6, 0.2, 0.05);
              }
            }
          } else {
            bx(band, 0, y, 0, l, 1.02, 0.2);
            bx(wall, 0, y + 2.75, -0.02, l, fh - 2.75, 0.2);
            bx(glass, 0, y + 1.0, -0.16, l - 0.1, 1.8, 0.05);
            if (!low) {
              for (let j = 0; j <= N * 3; j++) bx('#dfe3e1', -l / 2 + 0.05 + (j * (l - 0.1)) / (N * 3), y + 1.02, -0.1, 0.05, 1.74, 0.07);
              bx('#dfe3e1', 0, y + 2.1, -0.1, l, 0.05, 0.06);
            }
            bx('#e4e2da', 0, y + 2.78, 0.42, l, 0.08, 0.75);
          }
        }
      }
      for (let j = 0; j <= N; j++) if (k !== 'blank') bx(post, -l / 2 + j * w, y0, 0.12, 0.36, n * fh, 0.42, 0.02);
      bx(band, 0, top - 0.02, 0.02, l + 0.2, 0.62, 0.24);
      if (rim && l > 5) {
        const q = at(0, 0.1);
        b.box('#55697a', q[0], top + 0.42, q[1], l + 0.9, 0.1, 2.2, ry, 0.42, 0, 0);
      }
    };
    K.sides(p, side);
    for (const h of holes) K.sides(h, (m, ry, out, l, i, dir, q) => side(m, ry, [-out[0], -out[1]], l, i + 100, dir, q));
    return b;
  };
  K.clamp = clamp;
  return K;
}
