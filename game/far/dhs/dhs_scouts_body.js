// Looks and movement of the scouts. The body comes from people_old.js and is made into a boy: bigger head, narrow shoulders, thin limbs, larger eyes, a beret.
// Far away all of them are ONE skinned mesh (one draw call); the closest few get their own finer mesh.
import { person } from '../../body/people_old.js';
const { sin, cos, abs, min, max, PI, hypot, acos, atan2, sign } = Math,
  clamp = (v, a = 0, b = 1) => min(b, max(a, v)),
  mix = (a, b, t) => a + (b - a) * t,
  ss = (a, b, v) => {
    const t = clamp((v - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
const HIP = 0.89,
  SP = 0.92,
  CH = 1.13,
  SHY = 1.372,
  L1 = 0.42,
  L2 = 0.395,
  A1 = 0.27,
  A2 = 0.245,
  HY = 1.478,
  HC = 0.113,
  HZ = 0.014,
  EY = 0.004,
  X0 = 0.16 * 1.03,
  NARROW = 0.85;
const BONES = [
    'spine',
    'chest',
    'head',
    'lids',
    'mouth',
    'bag',
    'hold',
    'u0',
    'e0',
    'h0',
    'u1',
    'e1',
    'h1',
    't0',
    'k0',
    'f0',
    't1',
    'k1',
    'f1',
    'g0',
    'g1',
    'phone',
    'knife',
  ],
  NB = BONES.length,
  BERET = BONES.indexOf('bag'),
  HELMET = BERET + 1,
  BLUE = '#1f66c2',
  MOVED = ['spine', 'chest', 'head', 'u0', 'e0', 'h0', 'u1', 'e1', 'h1', 't0', 'k0', 'f0', 't1', 'k1', 'f1'];
const SKIN = [
    ['#efc6a4', 0],
    ['#e8b993', 1],
    ['#9c6642', 5],
    ['#f0c9a8', 0],
    ['#c98f65', 4],
    ['#e6b78e', 1],
    ['#8a5838', 6],
    ['#e0ad84', 2],
    ['#f2cdaf', 0],
    ['#bd8259', 4],
    ['#eabf9b', 0],
    ['#dfae88', 2],
    ['#7d4e33', 6],
    ['#ecc3a0', 0],
  ],
  HAIR = ['short', 'swept', 'fringe', 'short', 'swept', 'fringe', 'short'];
export function createBodies(ctx, T, K, N) {
  const { low } = K,
    V = (x, y, z) => new T.Vector3(x, y, z),
    list = [],
    origin = V(...K.at(-70, 0, -10)),
    NEAR = low ? 3 : 12,
    m1 = new T.Matrix4(),
    m2 = new T.Matrix4(),
    m3 = new T.Matrix4(),
    q1 = new T.Quaternion(),
    q2 = new T.Quaternion(),
    sh = V(0, 0, 0),
    dn = V(0, 0, 0),
    up = V(0, 0, 0),
    fo = V(0, 0, 0),
    pl = V(0, 0, 0),
    ax = V(0, 0, 0),
    E = new T.Euler();
  let mega = null,
    shown = true;

  // ---- the boy's shape
  const lookOf = (i) => {
    const [skin, tone] = SKIN[(i * 5 + 3) % SKIN.length];
    const r = (n) => abs(sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1;
    return {
      like: 7000 + i * 13,
      sex: 'm',
      skin,
      tone,
      hair: HAIR[(i * 3 + 1) % HAIR.length],
      hairC: ['#17151a', '#1d1917', '#201a18', '#141317'][i % 4],
      top: 'scout',
      topC: '#cfe0db',
      loose: 0.32,
      print: null,
      bottom: 'slacks',
      bottomC: '#123b33',
      belt: '#131416',
      shoe: 'laced',
      shoeC: '#121214',
      sock: '#a8966c',
      glasses: r(1) < 0.27 ? (r(2) < 0.5 ? 'round' : 'square') : null,
      bag: null,
      tube: false,
      lanyard: false,
      cap: null,
      coat: null,
      stub: false,
      watch: false,
      hands: 'hang',
      age: 0,
      w: r(3) ** 1.6 * 0.6,
      k: mix(0.79, 0.9, r(4)),
      jaw: r(5) * 0.7,
      nose: r(6) * 0.55,
      eye: 0.6 + r(7) * 0.4,
      brow: r(8) * 0.6,
      lip: r(9),
    };
  };
  /** Rings of points with colours, tied to the head. */
  const extra = (far) => {
    const p = [],
      n = [],
      c = [],
      w = [],
      idx = [],
      C = new T.Color(),
      at = [0, HY + HC, HZ];
    let on = BERET;
    const grid = (P, col, mid, closed = true) => {
      const base = p.length / 3,
        nc = P[0].length,
        N0 = new Float32Array(P.length * nc * 3),
        Q = P.flat(),
        tri = [];
      let vote = 0;
      for (let a = 0; a + 1 < P.length; a++)
        for (let b = 0; b < (closed ? nc : nc - 1); b++) {
          const q = (b + 1) % nc,
            i0 = a * nc + b,
            i1 = a * nc + q;
          tri.push([i0, i1, i1 + nc], [i0, i1 + nc, i0 + nc]);
        }
      for (const t of tri) {
        const [A, B, D] = t.map((i) => Q[i]),
          nn = fo.copy(B).sub(A).cross(up.copy(D).sub(A));
        if (nn.lengthSq() < 1e-16) continue;
        vote += nn.dot(dn.copy(A).sub(mid(A)));
        for (const i of t) {
          N0[i * 3] += nn.x;
          N0[i * 3 + 1] += nn.y;
          N0[i * 3 + 2] += nn.z;
        }
      }
      const f = vote < 0 ? -1 : 1;
      Q.forEach((v, i) => {
        const l = hypot(N0[i * 3], N0[i * 3 + 1], N0[i * 3 + 2]) || 1;
        p.push(v.x, v.y, v.z);
        n.push((N0[i * 3] / l) * f, (N0[i * 3 + 1] / l) * f, (N0[i * 3 + 2] / l) * f);
        C.set(typeof col === 'function' ? col(Math.floor(i / nc), i % nc) : col);
        c.push(C.r, C.g, C.b);
        w.push(on);
      });
      for (const [a, b, d] of tri) f > 0 ? idx.push(base + a, base + b, base + d) : idx.push(base + a, base + d, base + b);
    };
    const rod = (pts, r, col, seg = 6) => {
      const P = pts.map((q, i) => {
        const d = pts[min(pts.length - 1, i + 1)]
            .clone()
            .sub(pts[max(0, i - 1)])
            .normalize(),
          a = V(0, 0, 1).cross(d).normalize(),
          b = d.clone().cross(a);
        return Array.from({ length: seg }, (_, j) =>
          q
            .clone()
            .addScaledVector(a, cos((j / seg) * 2 * PI) * r)
            .addScaledVector(b, sin((j / seg) * 2 * PI) * r),
        );
      });
      let k = 0;
      grid(P, col, (A) => pts[min(pts.length - 1, Math.floor(k++ / 1e9))] ?? A);
    };
    // the beret: leather band, the crown pulled over to his right, a stiff front over the left eye for the badge
    const nu = far ? 16 : 44,
      G = '#1d4034',
      D = '#16332a',
      at2 = (k, u) => {
        const [y, g, pull] = k,
          s = sin(u),
          q = cos(u),
          right = max(0, -s),
          left = max(0, s);
        return V(
          s * 0.0885 * g - pull * 0.03 * (0.35 + right),
          at[1] + y - 0.006 * q * (1 - pull) + pull * min(1, g) * (0.014 * left * max(0, q + 0.4) - 0.03 * right),
          at[2] - 0.004 + q * 0.108 * g - pull * 0.004,
        );
      };
    const R = [
      [0.034, 0.985, 0],
      [0.036, 1.02, 0],
      [0.047, 1.025, 0],
      [0.049, 1.01, 0],
      [0.056, 1.09, 0.25],
      [0.066, 1.2, 0.6],
      [0.079, 1.24, 0.9],
      [0.092, 1.17, 1],
      [0.103, 1.0, 1],
      [0.111, 0.75, 1],
      [0.116, 0.45, 1],
      [0.118, 0.15, 1],
      [0.1185, 0.01, 1],
    ];
    grid(
      R.map((k, a) =>
        Array.from({ length: nu }, (_, i) => {
          const u = (i / nu) * 2 * PI,
            v = at2(k, u);
          if (a > 4 && !far) v.y += 0.0018 * sin(u * 5 + a * 1.3);
          return v;
        }),
      ),
      (a) => (a < 3 ? '#15171a' : a < 5 ? D : G),
      (A) => V(0, at[1] + 0.05, at[2]),
    );
    {
      const u = 0.5,
        o = at2([0.071, 1.225, 0.75], u),
        e = V(sin(u), 0.12, cos(u)).normalize(),
        t = V(cos(u), 0, -sin(u)),
        y = e.clone().cross(t).multiplyScalar(-1).normalize();
      if (y.y < 0) y.negate();
      const on = (a, b, f = 0.003) => o.clone().addScaledVector(t, a).addScaledVector(y, b).addScaledVector(e, f),
        disc = (r, f, col, m = far ? 8 : 20) =>
          grid(
            [
              [f - 0.002, r],
              [f, r],
              [f, 0.0003],
            ].map(([h, q]) => Array.from({ length: m }, (_, i) => on(cos((i / m) * 2 * PI) * q, sin((i / m) * 2 * PI) * q * 1.08, h))),
            col,
            () => on(0, 0, -0.02),
          );
      disc(0.0165, 0.003, '#c9a24a');
      disc(0.0135, 0.0042, '#7b1f28');
      if (!far)
        for (const s of [-1, 1]) {
          const pts = Array.from({ length: 13 }, (_, i) => {
              const a = (i / 12) * 2 * PI;
              return on(s * 0.0035 + cos(a) * 0.0062, sin(a) * 0.0046, 0.0055 + 0.0008 * s * sin(a * 2));
            }),
            P = pts.map((q, i) => {
              const d = pts[(i + 1) % 12].clone().sub(q).normalize(),
                b = d.clone().cross(e);
              return Array.from({ length: 5 }, (_, j) =>
                q
                  .clone()
                  .addScaledVector(e, cos(j * 1.2566) * 0.0012)
                  .addScaledVector(b, sin(j * 1.2566) * 0.0012),
              );
            });
          grid(P, '#f0dfa8', (A) => on(s * 0.0035, 0, 0.0055).lerp(A, 0.6));
        }
    }
    // the building helmet: plain shell with a short peak and an orange strap, no maker's mark
    on = HELMET;
    const hu = far ? 14 : 32,
      hv = far ? 5 : 11,
      e = (y, k, u, front = 0) =>
        V(sin(u) * 0.099 * k, at[1] + y - 0.004 * cos(u), at[2] - 0.004 + cos(u) * (0.12 * k + front * max(0, cos(u)) ** 3)),
      h0 = p.length / 3;
    grid(
      [
        [0.03, 0.97, 0],
        [0.026, 1.03, 0.022],
        [0.032, 1.05, 0.02],
        ...Array.from({ length: hv }, (_, i) => {
          const a = (((i + 0.35) / (hv - 0.65)) * PI) / 2;
          return [0.036 + 0.096 * sin(a), 1.03 * cos(a) + 0.002, 0];
        }),
      ].map(([y, k, f]) =>
        Array.from({ length: hu }, (_, i) => {
          const u = (i / hu) * 2 * PI,
            v = e(y, k, u, f);
          if (!far && y > 0.05) v.y += 0.003 * max(0, cos(u * 6)) ** 6 * k;
          return v;
        }),
      ),
      BLUE,
      () => V(0, at[1] + 0.05, at[2]),
    );
    const h1 = p.length / 3;
    for (const s of [-1, 1])
      grid(
        [
          [0.09, 0.034, 0.012],
          [0.087, -0.02, 0.018],
          [0.074, -0.07, 0.03],
          [0.045, -0.105, 0.046],
          [0.0, -0.117, 0.056],
        ].map(([x, y, z]) => [-1, 1].map((q) => V(s * x, at[1] + y, at[2] + z + q * 0.006))),
        '#e8792b',
        () => V(0, at[1], at[2]),
        false,
      );
    {
      const n0 = idx.length;
      for (let i = idx.length - 3; i >= 0; i -= 3) if (idx[i] >= h1) idx.push(idx[i], idx[i + 2], idx[i + 1]);
      void n0;
    }
    void rod;
    return { p, n, c, w, idx, h0, h1 };
  };
  const EX = [extra(false), extra(true)];
  /** For a distance: without the parts smaller than lim (buttons, stitches, badges). */
  /** For a boy far away: corners of one colour and one bone that lie close together become one. The face keeps more. */
  const weld = (I, pos, col, si, c0) => {
    const M = new Map(),
      R = Math.round,
      seen = new Int32Array(pos.length / 3).fill(-1),
      rep = (i) => {
        if (seen[i] >= 0) return seen[i];
        const y = pos[i * 3 + 1],
          c = y > 1.42 ? c0 * 0.62 : c0,
          k =
            (((((R(pos[i * 3] / c) + 512) * 1024 + R(y / c) + 512) * 1024 + R(pos[i * 3 + 2] / c) + 512) * 16 + R(col[i * 3] * 7)) * 16 +
              R(col[i * 3 + 1] * 7)) *
              16 +
            R(col[i * 3 + 2] * 7);
        const K = k * 32 + si[i * 4];
        let q = M.get(K);
        if (q === undefined) M.set(K, (q = i));
        return (seen[i] = q);
      },
      out = [];
    for (let i = 0; i < I.length; i += 3) {
      const a = rep(I[i]),
        b = rep(I[i + 1]),
        c = rep(I[i + 2]);
      if (a !== b && b !== c && a !== c) out.push(a, b, c);
    }
    return out;
  };
  const big = (I, pos, lim) => {
    const n = pos.length / 3,
      R = Int32Array.from({ length: n }, (_, i) => i),
      top = (i) => {
        while (R[i] !== i) i = R[i] = R[R[i]];
        return i;
      };
    for (let i = 0; i < I.length; i += 3) {
      const a = top(I[i]),
        b = top(I[i + 1]);
      if (a !== b) R[a] = b;
      const c = top(I[i + 2]),
        d = top(I[i]);
      if (c !== d) R[c] = d;
    }
    const B = new Float32Array(n * 6).map((_, i) => (i % 6 < 3 ? 9 : -9));
    for (let i = 0; i < n; i++) {
      const r = top(i) * 6;
      for (let k = 0; k < 3; k++) {
        B[r + k] = min(B[r + k], pos[i * 3 + k]);
        B[r + 3 + k] = max(B[r + 3 + k], pos[i * 3 + k]);
      }
    }
    const out = [];
    for (let i = 0; i < I.length; i += 3) {
      const r = top(I[i]) * 6;
      if (hypot(B[r + 3] - B[r], B[r + 4] - B[r + 1], B[r + 5] - B[r + 2]) > lim || (B[r + 1] > 1.55 && B[r + 2] > 0.05))
        out.push(I[i], I[i + 1], I[i + 2]);
    }
    return out;
  };
  /** Makes the grown-up mesh a boy's, once, and sews the beret on. */
  function boy(geo, far, L) {
    if (geo.userData.boy) return geo;
    const g = new T.BufferGeometry(),
      X = EX[far ? 1 : 0],
      P = geo.attributes.position,
      n0 = P.count,
      n1 = X.p.length / 3,
      SI = geo.attributes.skinIndex,
      SW = geo.attributes.skinWeight,
      CO = geo.attributes.color,
      join = (a, b, A) => {
        const r = new A(a.length + b.length);
        r.set(a);
        r.set(b, a.length);
        return r;
      },
      pos = join(P.array, X.p, Float32Array),
      hipW = 0.97 + L.w * 0.12,
      cy = HY + HC,
      isLid = new Uint8Array(n0);
    let lidZ = -1;
    for (let i = 0; i < n0; i++) {
      let x = pos[i * 3],
        y = pos[i * 3 + 1],
        z = pos[i * 3 + 2],
        arm = 0,
        leg = 0,
        hd = 0;
      for (let k = 0; k < 4; k++) {
        const b = BONES[SI.getComponent(i, k)],
          w = SW.getComponent(i, k);
        if (!w) continue;
        if (/^[uehg][01]$/.test(b)) arm += w;
        else if (/^[tkf][01]$/.test(b)) leg += w;
        else if (b === 'head' || b === 'lids' || b === 'mouth') hd += w;
        if (b === 'lids') isLid[i] = 1;
      }
      if (hd > 0.98) {
        if (isLid[i]) lidZ = max(lidZ, z);
        const s = x < 0 ? -1 : 1,
          dx = x - s * 0.031,
          dy = y - cy - EY,
          r = hypot(dx, dy);
        if (z > HZ + 0.05 && r < 0.034) {
          const f = 1 + 0.27 * ss(0.034, 0.018, r);
          x = s * 0.031 + dx * f;
          y = cy + EY + dy * f;
        }
        const t = y - cy;
        if (t < -0.02 && z > HZ - 0.03) {
          const f = ss(-0.02, -0.1, t);
          y += 0.019 * f;
          x *= 1 + 0.06 * sin(clamp(f) * PI) - 0.19 * ss(-0.045, -0.11, t);
          if (z > HZ + 0.04) z -= 0.007 * ss(-0.055, -0.105, t);
        }
        if (t > -0.05 && t < 0.02 && abs(x) < 0.024 && z > HZ + 0.084) {
          z = HZ + 0.084 + (z - HZ - 0.084) * 0.55;
          x *= 0.86;
        }
        if (t > 0.036) {
          const ex = x / 0.085,
            ez = (z - HZ + 0.004) / 0.103,
            q = hypot(ex, ez),
            m = 0.985 * Math.sqrt(max(0.02, 1 - ((t - 0.036) / 0.1) ** 2));
          if (q > m) {
            x *= m / q;
            z = HZ - 0.004 + ((z - HZ + 0.004) * m) / q;
          }
          y = min(y, cy + 0.108);
        }
      } else {
        const s = x < 0 ? -1 : 1,
          bx = x * NARROW,
          bz = z * 0.93;
        x = mix(bx, s * X0 * NARROW + (x - s * X0) * 0.92, arm);
        if (leg > 0 && y < 0.8) {
          const c = s * 0.086 * hipW,
            lx = c + (pos[i * 3] - c) * 0.9;
          x = mix(x, lx, ss(0.86, 0.7, y));
        }
        z = mix(bz, z * 0.92, arm);
        if (abs(pos[i * 3]) < 0.03 && y > 0.99 && y < 1.036 && z > 0 && CO.getX(i) > 0.25 && CO.getY(i) > CO.getX(i) * 1.12) z -= 0.022;
        if (y < 0.15) z = mix(pos[i * 3 + 2], z, ss(0.09, 0.15, y));
        if (y > 1.47 && !arm) {
          const f = mix(1, 0.93, ss(1.47, 1.5, y));
          x *= f;
          z *= f;
        }
      }
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;
    }
    const F = (a, n) => new T.BufferAttribute(a, n),
      si = new Uint8Array((n0 + n1) * 4),
      sw = new Float32Array((n0 + n1) * 4);
    for (let i = 0; i < n0 * 4; i++) {
      si[i] = SI.array[i];
      sw[i] = SW.array[i];
    }
    for (let i = 0; i < n1; i++) {
      si[(n0 + i) * 4] = X.w[i];
      sw[(n0 + i) * 4] = 1;
    }
    g.setAttribute('position', F(pos, 3));
    g.setAttribute('normal', F(join(geo.attributes.normal.array, X.n, Float32Array), 3));
    g.setAttribute('color', F(join(geo.attributes.color.array, X.c, Float32Array), 3));
    g.setAttribute('skinIndex', F(si, 4));
    g.setAttribute('skinWeight', F(sw, 4));
    const PH = BONES.indexOf('phone'),
      KN = PH + 1,
      G0 = BONES.indexOf('g0'),
      H0 = BONES.indexOf('h0'),
      top = (i) => {
        let b = 0;
        for (let k = 1; k < 4; k++) if (SW.getComponent(i, k) > SW.getComponent(i, b)) b = k;
        return SI.getComponent(i, b);
      },
      has = (i) => {
        for (let k = 0; k < 4; k++) if (SI.getComponent(i, k) === G0 && SW.getComponent(i, k) > 0) return true;
        return false;
      };
    if (L.white) {
      const c = g.attributes.color,
        w = new T.Color('#e6e7e3');
      for (let i = X.h0; i < X.h1; i++) c.setXYZ(n0 + i, w.r, w.g, w.b);
    }
    let I = [...geo.index.array].filter((_, q, a) => {
      q -= q % 3;
      const b = top(a[q]);
      return b < PH && b !== BERET && b !== HELMET;
    });
    {
      const F4 = [];
      for (let i = 0; i < n0; i++) if (has(i)) F4.push(i);
      if (F4.length && F4.length % 4 === 0) {
        for (const i of F4.slice(-F4.length / 4)) for (let k = 0; k < 4; k++) if (si[i * 4 + k] === G0) si[i * 4 + k] = KN;
        for (let i = F4.at(-1) + 1; i < n0 && SI.getComponent(i, 0) === H0; i++) {
          const w = ss(0.03, 0.055, SHY - A1 - A2 - P.getY(i));
          si[i * 4 + 1] = PH;
          sw[i * 4] = 1 - w;
          sw[i * 4 + 1] = w;
        }
      }
    }
    if (far) I = weld(big(I, pos, low ? 0.05 : 0.026), pos, g.attributes.color.array, si, low ? 0.03 : 0.018);
    I.push(...X.idx.map((i) => i + n0));
    g.setIndex(I);
    g.boundingSphere = new T.Sphere(V(0, 0.9, 0), 1.6);
    g.userData = { boy: true, lidZ, dot: weld(I, pos, g.attributes.color.array, si, far ? (low ? 0.055 : 0.04) : 0.03) };
    return g;
  }
  function make(k) {
    const o = k.body,
      L = lookOf(k.i),
      p = person(L),
      mesh = p.g.children.find((q) => q.isSkinnedMesh),
      near = mesh.geometry;
    mesh.onBeforeRender(null, null, { matrixWorld: { elements: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 500, 0, 0, 1] }, fov: 55 });
    const farG = mesh.geometry,
      mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
    o.p = p;
    const lk = { ...p.look, white: k.i % 6 === 4 };
    o.far = boy(farG, true, lk);
    o.near = boy(near, false, lk);
    p.g.remove(mesh);
    near.dispose();
    farG.dispose();
    o.mat = mat;
    const B = (o.B = p.bones);
    p.g.scale.setScalar(1);
    p.g.position.set(0, 0, 0);
    for (const j of [0, 1]) B['u' + j].position.x = (j ? 1 : -1) * X0 * NARROW;
    B.knife.position.copy(B.g0.position);
    B.phone.position.set(0.002, -0.03, 0.028);
    for (const n of ['bag', 'hold']) {
      B.head.add(B[n]);
      B[n].position.set(0, 0, 0);
    }
    for (const n of ['knife', 'phone', 'bag', 'hold']) {
      B[n].scale.setScalar(1);
      B[n].quaternion.identity();
    }
    B.lids.position.z = (o.near.userData.lidZ || 0.094) - 0.0155 - HZ + (HZ + 0.006);
    p.g.updateMatrixWorld(true);
    const bones = BONES.map((n) => B[n]);
    o.bones = bones;
    o.inv = bones.map((b) => b.matrixWorld.clone().invert());
    o.sk = new T.Skeleton(bones, o.inv);
    {
      const g = o.near,
        a = g.index.array,
        D = g.userData.dot,
        J = new Uint32Array(a.length + D.length);
      J.set(a);
      J.set(D, a.length);
      g.setIndex(new T.BufferAttribute(J, 1));
      g.setDrawRange(0, a.length);
    }
    o.mesh = new T.SkinnedMesh(o.near, mat);
    o.mesh.onBeforeShadow = () => {
      const q = o.near.userData.dot.length;
      o.near.setDrawRange(o.near.index.count - q, q);
    };
    o.mesh.onAfterShadow = () => o.near.setDrawRange(0, o.near.index.count - o.near.userData.dot.length);
    o.mesh.castShadow = o.mesh.receiveShadow = true;
    o.mesh.boundingSphere = new T.Sphere(V(0, 0.9, 0), 1.7);
    o.mesh.bind(o.sk, new T.Matrix4());
    o.mesh.visible = false;
    p.g.add(o.mesh);
    B.head.scale.setScalar(1.03 / L.k);
    for (const j of [0, 1]) B['h' + j].scale.setScalar(1.05);
    p.g.scale.setScalar(L.k);
    p.g.userData.live = true;
    p.g.traverse((q) => {
      q.userData.live = true;
    });
    o.moved = MOVED.map((n) => B[n]);
    o.cur = o.moved.map((b) => ({ q: b.quaternion.clone(), p: b.position.clone() }));
    o.snap = o.moved.map((b) => ({ q: b.quaternion.clone(), p: b.position.clone() }));
    o.ready = true;
  }
  /** All of them in one mesh, for a distance. */
  function gather() {
    let nv = 0,
      ni = 0;
    for (const o of list) {
      nv += o.far.attributes.position.count;
      ni += o.far.index.count;
    }
    const P = new Float32Array(nv * 3),
      Nn = new Float32Array(nv * 3),
      C = new Uint8Array(nv * 3),
      S = new Uint16Array(nv * 4),
      W = new Float32Array(nv * 4),
      I = new Uint32Array(ni);
    let v = 0,
      i = 0;
    list.forEach((o, n) => {
      o.v0 = v;
      const a = o.far.attributes,
        m = a.position.count;
      P.set(a.position.array, v * 3);
      Nn.set(a.normal.array, v * 3);
      for (let q = 0; q < m * 3; q++) C[v * 3 + q] = clamp(a.color.array[q]) * 255;
      for (let q = 0; q < m * 4; q++) S[v * 4 + q] = a.skinIndex.array[q] + n * NB;
      W.set(a.skinWeight.array, v * 4);
      const J = o.far.index.array;
      for (let q = 0; q < J.length; q++) I[i + q] = J[q] + v;
      v += m;
      i += J.length;
    });
    const g = new T.BufferGeometry(),
      A = (a, n, z) => new T.BufferAttribute(a, n, z);
    g.setAttribute('position', A(P, 3));
    g.setAttribute('normal', A(Nn, 3));
    g.setAttribute('color', A(C, 3, true));
    g.setAttribute('skinIndex', A(S, 4));
    g.setAttribute('skinWeight', A(W, 4));
    g.setIndex(A(I, 1));
    const dummy = Array.from({ length: list.length * NB }, () => new T.Bone()),
      sk = new T.Skeleton(dummy);
    sk.boneMatrices.fill(0);
    sk.computeBoneTexture();
    sk.update = () => {};
    mega = new T.SkinnedMesh(g, list[0].mat);
    mega.bindMode = 'detached';
    mega.position.copy(origin);
    mega.bind(sk, new T.Matrix4());
    mega.castShadow = !low;
    mega.receiveShadow = true;
    mega.boundingSphere = new T.Sphere(V(0, 0, 0), 1);
    mega.userData.live = true;
    mega.visible = shown;
    ctx.scene.add(mega);
  }

  // ---- posing. Space: metres of an average body, x = his left, z = ahead. Side 0 = right
  const reach = (B, j, x, y, z, twist = 0, wx = 0, px = 0.35, py = -1, pz = -0.35, wz = 0) => {
    const s = j ? 1 : -1;
    m2.compose(B.chest.position, B.chest.quaternion, B.chest.scale);
    m1.compose(B.spine.position, B.spine.quaternion, B.spine.scale).multiply(m2);
    sh.copy(B['u' + j].position).applyMatrix4(m1);
    dn.set(x, y, z).sub(sh);
    const d = clamp(dn.length(), 0.1, A1 + A2 - 0.003);
    dn.normalize();
    pl.set(s * px, py, pz)
      .addScaledVector(dn, -(s * px * dn.x + py * dn.y + pz * dn.z))
      .normalize();
    const c = clamp((A1 * A1 + d * d - A2 * A2) / (2 * A1 * d), -1, 1),
      u = up
        .copy(dn)
        .multiplyScalar(c)
        .addScaledVector(pl, Math.sqrt(1 - c * c));
    fo.copy(dn).multiplyScalar(d).addScaledVector(u, -A1).normalize();
    const be = acos(clamp(fo.dot(u), -1, 1));
    fo.addScaledVector(u, -fo.dot(u)).normalize();
    u.negate();
    ax.crossVectors(u, fo);
    m2.makeBasis(ax, u, fo);
    q1.setFromRotationMatrix(m2);
    q2.setFromRotationMatrix(m1).invert();
    B['u' + j].quaternion.copy(q2.multiply(q1));
    B['e' + j].rotation.set(-be, s * twist * 0.75, 0);
    B['h' + j].rotation.set(wx, s * twist * 0.75, s * wz);
  };
  /** Turns hand j: fingers along f, palm towards p (body space), mixed in by k. */
  const fv = V(0, 0, 0),
    pv = V(0, 0, 0),
    yv = V(0, 0, 0),
    q3 = new T.Quaternion();
  const aim = (B, j, f, p, k = 1) => {
    fv.set(...f).normalize();
    yv.copy(fv).negate();
    pv.set(...p).multiplyScalar(j ? -1 : 1);
    pv.addScaledVector(yv, -pv.dot(yv)).normalize();
    up.crossVectors(pv, yv);
    m2.makeBasis(pv, yv, up);
    q2.setFromRotationMatrix(m2);
    q3.copy(B.spine.quaternion)
      .multiply(B.chest.quaternion)
      .multiply(B['u' + j].quaternion)
      .multiply(B['e' + j].quaternion)
      .invert()
      .multiply(q2);
    B['h' + j].quaternion.slerp(q3, k);
  };
  const hips = (B, x, y, z) => {
    B.spine.position.set(x, SP + y, z);
    B.t0.position.set(-0.086 + x, HIP + y, z);
    B.t1.position.set(0.086 + x, HIP + y, z);
  };
  /** Foot of side j to x, z (ankle at height y), sole tilted by tip, toes turned out by out. Knees go where the toes point. */
  const foot = (B, j, x, z, out = 0.1, y = 0.075, tip = 0) => {
    const s = j ? 1 : -1,
      T0 = B['t' + j],
      dx = x - T0.position.x,
      h = T0.position.y - y,
      dz = z - T0.position.z,
      c = cos(s * out),
      n = sin(s * out),
      fx = dx * c - dz * n,
      fz = dx * n + dz * c,
      l = hypot(h, fx),
      d = clamp(hypot(l, fz), 0.2, L1 + L2 - 0.002),
      be = acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)),
      kn = PI - acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1)),
      tx = atan2(-fz, l) - be,
      roll = atan2(fx, h);
    q1.setFromEuler(E.set(0, s * out, 0));
    q2.setFromEuler(E.set(0, 0, roll));
    T0.quaternion
      .copy(q1)
      .multiply(q2)
      .multiply(q1.setFromEuler(E.set(tx, 0, 0)));
    B['k' + j].rotation.set(kn, 0, 0);
    B['f' + j].rotation.set(tip - tx - kn, 0, -roll);
  };
  /** Speed of a planted foot in people_old.js's walk at speed v, for legs of full size. */
  const planted = (v) => {
    const jog = ss(1.9, 2.8, v),
      run = ss(4.1, 5.4, v),
      G = (a, b, c) => mix(mix(a, b, jog), c, run),
      k = clamp(v / 0.9, 0.25, 1);
    return ((G(0.25, 0.25, 0.27) + G(0.31, 0.37, 0.45)) * k * G(0.5 + 0.45 * min(1.25, v / 1.25), 1.35, 1.56)) / G(0.61, 0.4, 0.33);
  };
  /** Makes the step r times as long, so that the planted foot stays where it is. */
  const stride = (B, r) => {
    for (const j of [0, 1]) {
      const t = B['t' + j].rotation,
        k = B['k' + j].rotation,
        f = B['f' + j].rotation,
        w = t.x + k.x + f.x,
        z = -(L1 * sin(t.x) + L2 * sin(t.x + k.x)) * r,
        h = L1 * cos(t.x) + L2 * cos(t.x + k.x),
        d = clamp(hypot(z, h), 0.2, L1 + L2 - 0.004),
        be = acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)),
        kn = PI - acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
      t.x = atan2(-z, h) - be;
      k.x = kn;
      f.x = w - t.x - kn;
    }
  };
  const trunk = (B, s, c, h) => {
    B.spine.rotation.set(...s);
    B.chest.rotation.set(...c);
    B.head.rotation.set(...h);
  };
  const POSE = {
    attention(B, t, o) {
      const b = sin(o.t * 1.6 + o.s) * 0.006;
      hips(B, 0, 0, 0);
      trunk(B, [-0.02, 0, 0], [-0.05 - b, 0, 0], [0.04, 0, 0]);
      for (const j of [0, 1]) {
        foot(B, j, (j ? 1 : -1) * 0.05, -0.012, 0.36);
        reach(B, j, (j ? 1 : -1) * 0.196, 0.862, 0.002, 0, 0, 0.2, 0, -1);
      }
      o.curl = [1.15, 1.15];
    },
    atease(B, t, o) {
      const b = sin(o.t * 1.4 + o.s) * 0.01,
        w = 0.012 * sin(o.t * 0.35 + o.s);
      hips(B, w, -0.012, 0);
      trunk(B, [-0.01, 0, -w], [-0.03 - b, 0, 0], [0.03, 0.12 * sin(o.t * 0.4 + o.s * 3), 0]);
      for (const j of [0, 1]) foot(B, j, (j ? 1 : -1) * 0.155, -0.01, 0.26);
      reach(B, 0, 0.005, 0.965, -0.155, 0.3, 0, 1, -0.1, -0.5);
      reach(B, 1, 0.02, 0.945, -0.185, 0.3, 0, 1, -0.1, -0.5);
      o.curl = [0.7, 0.9];
    },
    salute(B, t, o) {
      POSE.attention(B, t, o);
      const k = ss(0, 0.26, t),
        end = o.secs ? ss(o.secs - 0.24, o.secs, t) : 0,
        q = k * (1 - end),
        arc = sin(PI * q);
      reach(
        B,
        0,
        mix(-0.196, -0.215, q) - 0.04 * arc,
        mix(0.862, 1.56, q),
        mix(0.002, 0.095, q) + 0.13 * arc,
        mix(0, -0.7, q),
        0,
        mix(0.2, 1, q),
        mix(0, -0.55, q),
        mix(-1, -0.15, q),
      );
      aim(B, 0, [0.72, 0.68, -0.02], [0.1, -0.5, 0.86], q * q);
      o.curl[0] = mix(1.15, -0.02, q);
      o.three = q;
    },
    hat(B, t, o) {
      POSE.attention(B, t, o);
      const q = ss(0, 0.3, t) - ss(0.55, 0.9, t);
      trunk(B, [-0.02, 0, 0], [-0.03, 0, 0], [0.04 + 0.1 * q, 0, 0]);
      for (const j of [0, 1]) {
        const s = j ? 1 : -1;
        reach(
          B,
          j,
          s * mix(0.196, 0.115, q),
          mix(0.862, 1.665, q),
          mix(0.002, 0.04, q) + 0.16 * sin(PI * q),
          -0.3 * q,
          0,
          mix(0.2, 1, q),
          mix(0, -0.5, q),
          mix(-1, -0.1, q),
        );
        aim(B, j, [-s * 0.35, 0.9, -0.1], [-s, -0.3, 0], q * q);
      }
      o.curl = [mix(1.15, 0.5, q), mix(1.15, 0.5, q)];
    },
    bow(B, t, o) {
      const A = o.deep,
        b = ss(0, 0.46, t) - ss(1.02, 1.68, t),
        h = ss(0, 0.32, t) - ss(1.18, 1.8, t),
        dip = 0.03 * sin(clamp((t - 0.42) / 0.3) * PI);
      hips(B, 0, -0.012 * b, -0.1 * b * A);
      trunk(B, [(0.6 * b + dip) * A - 0.02, 0, 0], [0.2 * b * A - 0.05 * (1 - b), 0, 0], [0.04 + 0.2 * h, 0, 0]);
      for (const j of [0, 1]) {
        const s = j ? 1 : -1;
        foot(B, j, s * 0.05, -0.012, 0.36);
        reach(B, j, s * mix(0.196, 0.135, b), mix(0.862, 0.79, b), mix(0.002, 0.075, b), -0.15 * b, 0.1 * b, 0.6, 0, -1);
      }
      o.curl = [mix(1.15, 0.12, b), mix(1.15, 0.12, b)];
      o.lids = 0.45 * h;
    },
    lash(B, t, o) {
      const kneel = o.low,
        T0 = 1.9,
        c = (t / T0 + o.s) % 1,
        a = (-c / 0.62) * 2 * PI * 1.0,
        turnS = c < 0.62,
        pull = turnS ? 0 : sin(PI * clamp((c - 0.62) / 0.38)),
        y = kneel ? 0.62 : 1.02,
        z = kneel ? 0.4 : 0.37,
        sw = turnS ? sin(a) : 0;
      if (kneel) {
        hips(B, 0, -0.415, -0.02 - 0.03 * pull);
        foot(B, 1, 0.12, 0.27, 0.15);
        foot(B, 0, -0.1, -0.36, 0.05, 0.1, 1.15);
        trunk(B, [0.2 - 0.12 * pull, 0.05 * sw, 0], [0.16 - 0.1 * pull, 0.06 * sw, 0], [0.22, 0, 0]);
      } else {
        hips(B, 0, -0.035, -0.055 - 0.04 * pull);
        foot(B, 1, 0.13, 0.1, 0.15);
        foot(B, 0, -0.13, -0.1, 0.25);
        trunk(B, [0.2 - 0.14 * pull, 0.05 * sw, 0], [0.13 - 0.12 * pull, 0.07 * sw, 0], [0.26 + 0.05 * pull, 0, 0]);
      }
      const hx = turnS ? 0.105 * cos(a) - 0.02 : mix(0.085, -0.23, pull),
        hz = turnS ? z + 0.105 * sin(a) - 0.055 : z - 0.05 - 0.07 * pull;
      reach(B, 0, hx, y + 0.02 * sin(a * 2) * turnS, hz, -0.5, 0.15, 0.9, -0.6, -0.3);
      reach(B, 1, turnS ? 0.1 : mix(0.1, 0.235, pull), y - 0.05, turnS ? z - 0.07 : z - 0.07 - 0.05 * pull, -0.4, 0.1, 0.9, -0.6, -0.3);
      o.curl = [1.35, 1.35];
      o.rope = [[0, y - 0.01, z]];
    },
    knot(B, t, o) {
      const a = t * 5.2,
        pull = max(0, sin(t * 2.1)) ** 3;
      hips(B, 0, -0.01, 0);
      trunk(B, [0.02, 0, 0], [0.06, 0, 0], [0.32, 0, 0]);
      foot(B, 0, -0.1, 0, 0.2);
      foot(B, 1, 0.1, 0.02, 0.2);
      reach(B, 0, -0.045 - 0.09 * pull + 0.03 * cos(a) * (1 - pull), 1.12 + 0.03 * sin(a) * (1 - pull), 0.25, -0.2, 0, 0.8, -1, 0);
      reach(B, 1, 0.045 + 0.09 * pull, 1.12 - 0.02 * sin(a) * (1 - pull), 0.25, -0.2, 0, 0.8, -1, 0);
      o.curl = [1.2, 1.2];
      o.rope = [];
    },
    haul(B, t, o) {
      const T0 = 1.5,
        c = (t / T0 + o.s * 0.13) % 1,
        lean = 0.5 - 0.5 * cos(c * 4 * PI),
        G = (p) => (p < 0.58 ? ss(0, 1, p / 0.58) : 1 - ss(0, 1, (p - 0.58) / 0.42)),
        L = (p) => (p < 0.58 ? 0 : sin((PI * (p - 0.58)) / 0.42));
      hips(B, 0, -0.1 - 0.02 * lean, -0.09 - 0.05 * lean);
      foot(B, 1, 0.09, 0.24, 0.05, 0.075, -0.05);
      foot(B, 0, -0.13, -0.27, 0.5);
      trunk(B, [-0.1 - 0.13 * lean, 0, 0], [0.02 - 0.05 * lean, 0.22 * cos(c * 2 * PI), 0], [-0.06, 0, 0]);
      for (const j of [0, 1]) {
        const p = (c + j * 0.5) % 1,
          g = G(p),
          l = L(p);
        reach(B, j, (j ? 1 : -1) * (0.02 + 0.09 * l), mix(1.37, 1.1, g) + 0.03 * l, mix(0.44, 0.14, g), -0.6, 0.1, 0.9, -0.5, -0.4);
      }
      o.curl = [1.4, 1.4];
      o.haul = true;
    },
    hammer(B, t, o) {
      const T0 = 1.15,
        c = (t / T0 + o.s * 0.3) % 1,
        u = c < 0.52 ? ss(0, 0.5, c) : c < 0.7 ? 1 - ((c - 0.52) / 0.18) ** 2 : 0.16 * sin(PI * clamp((c - 0.7) / 0.16));
      hips(B, 0, -0.13 - 0.03 * (1 - u), -0.09);
      foot(B, 1, 0.14, 0.18, 0.15);
      foot(B, 0, -0.14, -0.14, 0.3);
      trunk(B, [0.38 - 0.16 * u, -0.05 * u, 0], [0.18 - 0.12 * u, -0.22 * u, 0], [0.12 - 0.1 * u, 0.12 * u, 0]);
      reach(B, 0, mix(-0.09, -0.25, u), mix(0.8, 1.52, u), mix(0.4, 0.08, u), -0.1, 0, 1, -0.4, -0.4);
      {
        const f = mix(-0.15, 2.75, u);
        aim(B, 0, [0, -cos(f), sin(f)], [1, 0, 0]);
      }
      reach(B, 1, 0.16, 0.6, 0.2, -0.7, 0, 0.9, 0.2, -0.6);
      o.curl = [1.4, 0.4];
      o.mallet = true;
      o.hit = c >= 0.7 && (o.c0 ?? 0) < 0.7;
      o.c0 = c;
    },
    cheer(B, t, o) {
      const a = t * 8.4 + o.s,
        h = max(0, sin(a)),
        j2 = 0.055 * h;
      hips(B, 0, j2 - 0.045 * max(0, -sin(a)), 0);
      trunk(B, [-0.04, 0, 0.04 * sin(a / 2)], [-0.08, 0.1 * sin(a / 2), 0], [-0.14, 0, 0.05 * sin(a / 2)]);
      for (const j of [0, 1]) {
        const s = j ? 1 : -1;
        foot(B, j, s * 0.1, 0, 0.2, 0.075 + j2 * 0.9, 0.5 * h);
        reach(B, j, s * 0.31, 1.7 + 0.12 * sin(a + j * PI), 0.06, -0.6, 0, 1, -0.5, -0.2);
        aim(B, j, [s * 0.05, 1, 0.05], [-s * 0.6, 0, 0.8]);
      }
      o.curl = [1.3, 1.3];
      o.mouth = 0.8;
    },
    ashamed(B, t, o) {
      const k = ss(0, 0.1, (o.t * 0.23 + o.s) % 1) * ss(0.42, 0.3, (o.t * 0.23 + o.s) % 1),
        f = sin(o.t * 6) * k;
      hips(B, 0.018, -0.008, 0);
      trunk(B, [0.05, 0, -0.02], [0.2, 0.04 * sin(o.t * 0.7), 0], [0.44, 0.14 * sin(o.t * 0.5 + o.s), 0.03]);
      foot(B, 1, 0.085, 0, 0.1);
      foot(B, 0, -0.095, 0.03 + 0.035 * f, -0.12, 0.075 + 0.008 * k, 0.12 * k);
      reach(B, 0, -0.085, 0.93, 0.13, -0.2, 0, 1, -0.4, -0.2);
      reach(B, 1, 0.075, 0.935, 0.15, -0.2, 0, 1, -0.4, -0.2);
      aim(B, 0, [0.62, -0.75, 0.05], [0.2, 0, -1]);
      aim(B, 1, [-0.62, -0.75, 0.05], [-0.2, 0, -1]);
      o.curl = [0.6, 0.7];
      o.lids = 0.4;
    },
    carry(B, t, o, v) {
      if (v < 0.1) {
        hips(B, 0.01, 0, 0);
        foot(B, 0, -0.1, 0, 0.2);
        foot(B, 1, 0.1, 0.01, 0.2);
        trunk(B, [0, 0, 0.05], [0.01, 0, -0.02], [0.02, 0.1, 0.05]);
        reach(B, 1, 0.2, 0.87, 0.01, 0, 0, 0.3, 0, -1);
      }
      reach(B, 0, -0.19, 1.4, 0.23, 0.9, -0.5, 0.9, -1, 0.1);
      o.curl = [1.2, 0.4];
      o.log = true;
    },
  };
  /** Down on one knee with a spar at the right side: q 0 at the shoulder, 1 on the ground. */
  const squat = (B, o, q, h) => {
    hips(B, 0, -0.42 * q, -0.03 * q);
    foot(B, 1, mix(0.1, 0.12, q), mix(0.01, 0.28, q), 0.15);
    foot(B, 0, -0.1, -0.36 * q, 0.1, mix(0.075, 0.1, q), 1.15 * q);
    trunk(B, [0.42 * q, 0, -0.06 * q], [0.3 * q, 0, -0.04 * q], [0.1 * q, 0, 0]);
    reach(B, 0, -0.2, mix(0.34, 1.4, h), mix(0.26, 0.23, h), 0.9 * h, -0.5 * h, 0.9, mix(-0.2, -1, h), 0.1);
    reach(B, 1, mix(-0.03, 0.2, h * h), mix(0.36, 0.87, h), mix(0.34, 0.01, h * h), 0, 0, 0.5, 0, -1);
    o.curl = [1.2, mix(1.2, 0.4, h)];
  };
  POSE.lower = (B, t, o) => {
    const u = ss(1.3, 2, t);
    squat(B, o, ss(0, 0.85, t) * (1 - u), t < 1.3 ? 1 - ss(0.05, 0.85, t) : 0);
    if (u > 0) {
      reach(B, 0, -0.2, mix(0.34, 0.87, u), mix(0.26, 0.01, u), 0, 0, 0.3, 0, -1);
      reach(B, 1, mix(-0.03, 0.2, u), mix(0.36, 0.87, u), mix(0.34, 0.01, u), 0, 0, 0.3, 0, -1);
    }
  };
  POSE.lift = (B, t, o) => {
    const d = ss(0, 0.5, t);
    squat(B, o, d * (1 - ss(0.6, 1.4, t)), ss(0.6, 1.4, t));
    if (d < 1)
      for (const j of [0, 1])
        reach(B, j, j ? mix(0.2, -0.03, d) : -0.2, mix(0.87, j ? 0.36 : 0.34, d), mix(0.01, j ? 0.34 : 0.26, d), 0, 0, 0.3, 0, -1);
  };
  POSE.sit = null;
  POSE.stand = null;
  POSE.talk = null;

  // ---- things in their hands: one instanced mesh each
  const props = (() => {
    const cyl = (r0, r1, c, seg) => {
        const g = new T.CylinderGeometry(r1, r0, 1, seg, 1).rotateX(PI / 2);
        g.setAttribute(
          'color',
          new T.Float32BufferAttribute(Array.from({ length: g.attributes.position.count }, () => new T.Color(c).toArray()).flat(), 3),
        );
        return g;
      },
      box = (w, h, d, x, y, z, c) => {
        const g = new T.BoxGeometry(w, h, d).translate(x, y, z);
        g.setAttribute(
          'color',
          new T.Float32BufferAttribute(Array.from({ length: g.attributes.position.count }, () => new T.Color(c).toArray()).flat(), 3),
        );
        return g;
      };
    const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }),
      inst = (g, n) => {
        const m = new T.InstancedMesh(g, mat, n);
        m.count = 0;
        m.frustumCulled = false;
        m.castShadow = !low;
        m.userData.live = true;
        ctx.scene.add(m);
        return m;
      };
    const mg = cyl(0.013, 0.012, '#b98a56', 10).translate(0, 0, 0.5);
    mg.scale(1, 1, 0.3);
    mg.translate(0, 0, -0.05);
    const hd = box(0.075, 0.13, 0.075, 0, 0, 0.26, '#8d6a42'),
      merge = (a, b) => {
        const g = new T.BufferGeometry();
        for (const n of ['position', 'normal', 'color'])
          g.setAttribute(n, new T.Float32BufferAttribute([...a.attributes[n].array, ...b.attributes[n].array], 3));
        g.setIndex([...a.index.array, ...[...b.index.array].map((i) => i + a.attributes.position.count)]);
        return g;
      };
    const blob = new T.CircleGeometry(0.3, 14).rotateX(-PI / 2);
    return {
      rope: inst(cyl(0.0085, 0.0085, '#cdb47c', 6), N * 4),
      log: inst(cyl(0.036, 0.03, '#b08a58', low ? 8 : 16), N),
      mallet: inst(merge(mg, hd), N),
      blob: low
        ? (() => {
            const m = new T.InstancedMesh(
              blob,
              new T.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.26, depthWrite: false }),
              N,
            );
            m.count = 0;
            m.frustumCulled = false;
            m.userData.live = true;
            ctx.scene.add(m);
            return m;
          })()
        : null,
    };
  })();
  const bar = (m, a, b) => {
      const d = fo.copy(b).sub(a),
        l = d.length();
      if (l < 0.01) return;
      d.divideScalar(l);
      m3.compose(sh.copy(a).addScaledVector(d, l / 2), q1.setFromUnitVectors(ax.set(0, 0, 1), d), pl.set(1, 1, l));
      m.setMatrixAt(m.count++, m3);
    },
    hand = (o, j, v) => v.set((j ? 1 : -1) * -0.004, -0.085, 0.004).applyMatrix4(o.B['h' + j].matrixWorld),
    body = (o, v, x, y, z) => v.set(x, y, z).applyMatrix4(o.p.g.matrixWorld),
    va = V(0, 0, 0),
    vb = V(0, 0, 0),
    vc = V(0, 0, 0);

  const clampTo = (d, m) => max(-m, min(m, d));
  let pickT = 0,
    n = 0;
  function frame(kids, dt, t, P, cam) {
    if (!mega) {
      let made = false;
      for (const o of list)
        if (!o.ready) {
          make(o.k);
          made = true;
          break;
        }
      if (!made) gather();
      else return;
    }
    if (!cam) return;
    n++;
    const cx = cam.position.x,
      cz = cam.position.z,
      cy = cam.position.y;
    for (const o of list) {
      o.d = hypot(o.k.x - cx, o.k.z - cz, o.k.y + 1 - cy);
      const near = hypot(o.k.x - cx, o.k.z - cz) < (o.hide ? 0.75 : 0.6) && cy > o.k.y - 0.2 && cy < o.k.y + 2;
      if (near !== !!o.hide) {
        o.hide = near;
        o.dirty = true;
        pickT = 0;
      }
    }
    if ((pickT -= dt) < 0) {
      pickT = 0.2;
      [...list]
        .sort((a, b) => a.d - (a.mesh.visible ? 0.8 : 0) - b.d + (b.mesh.visible ? 0.8 : 0))
        .forEach((o, i) => {
          const on = (i < NEAR || !!o.k.ghost) && !o.hide && o.d < (o.mesh.visible ? 1 : 0) + (low ? 7 : 10);
          if (on !== o.mesh.visible) {
            o.mesh.visible = on;
            if (on) ctx.scene.add(o.p.g);
            else ctx.scene.remove(o.p.g);
            o.dirty = true;
          }
        });
    }
    for (const q of ['rope', 'log', 'mallet']) props[q].count = 0;
    if (props.blob) props.blob.count = 0;
    const M = mega.skeleton.boneMatrices,
      S = mega.boundingSphere;
    let far = 0,
      any = false,
      x0 = 1e9,
      x1 = -1e9,
      z0 = 1e9,
      z1 = -1e9;
    for (const o of list) {
      const to = o.k.ghost ? 0.22 : 1,
        f = o.fade ?? 1;
      if (f !== to) {
        o.fade = f + clampTo(to - f, dt * 3);
        if (!o.faint) {
          o.faint = o.mat.clone();
          o.faint.transparent = true;
          o.faint.onBeforeCompile = o.mat.onBeforeCompile;
          o.faint.customProgramCacheKey = o.mat.customProgramCacheKey;
        }
        o.faint.opacity = o.fade;
        o.mesh.material = o.fade < 1 ? o.faint : o.mat;
      }
    }
    for (const o of list) {
      const k = o.k;
      o.acc = (o.acc ?? 0) + dt;
      const every = o.d < 16 ? 1 : o.d < 34 ? 2 : o.d < 60 ? 4 : 10,
        due = o.dirty || (n + k.i) % every === 0;
      if (due) {
        pose(o, k, min(0.1, o.acc), t, P);
        o.acc = 0;
        const g = o.p.g;
        g.updateMatrixWorld(true);
        const at = k.i * NB * 16;
        if (o.mesh.visible || o.hide) M.fill(0, at, at + NB * 16);
        else
          for (let b = 0; b < NB; b++) {
            m1.multiplyMatrices(o.bones[b].matrixWorld, o.inv[b]);
            m1.elements[12] -= origin.x;
            m1.elements[13] -= origin.y;
            m1.elements[14] -= origin.z;
            m1.toArray(M, at + b * 16);
          }
        any = true;
        o.dirty = false;
      }
      if (!o.mesh.visible) {
        far++;
        x0 = min(x0, k.x);
        x1 = max(x1, k.x);
        z0 = min(z0, k.z);
        z1 = max(z1, k.z);
      }
      if (props.blob && o.d < 40) {
        m3.makeScale(1, 1, 1).setPosition(k.x, k.y + 0.02, k.z);
        props.blob.setMatrixAt(props.blob.count++, m3);
      }
      if (o.d < 40 && k.opt?.prop !== false) {
        if (o.rope) {
          hand(o, 0, va);
          hand(o, 1, vb);
          if (o.rope.length) {
            body(o, vc, ...o.rope[0]);
            bar(props.rope, va, vc);
            bar(props.rope, vb, vc);
          } else {
            bar(props.rope, va, vb);
            vc.copy(va);
            vc.y -= 0.16;
            bar(props.rope, va, vc);
            vc.copy(vb);
            vc.y -= 0.14;
            bar(props.rope, vb, vc);
          }
        }
        if (o.haul) {
          hand(o, 0, va);
          hand(o, 1, vb);
          const f = (va.x - vb.x) * sin(k.h) + (va.z - vb.z) * cos(k.h) > 0 ? va : vb,
            r = f === va ? vb : va;
          bar(props.rope, r, f);
          if (k.opt?.to) vc.set(...K.at(...k.opt.to));
          else body(o, vc, 0, 2.1, 1.7);
          bar(props.rope, f, vc);
          body(o, vc, -0.3, 0.02, 0.12);
          bar(props.rope, r, vc);
        }
        if (o.log) {
          body(o, va, -0.18, 1.46, -0.75);
          body(o, vb, -0.18, 1.435, 1.05);
          bar(props.log, va, vb);
        }
        if (o.mallet) {
          m3.copy(o.B.h0.matrixWorld).multiply(m2.makeTranslation(0.004, -0.088, 0));
          props.mallet.setMatrixAt(props.mallet.count++, m3);
          if (o.hit && o.d < 14) ctx.hands?.sound?.('wood', [k.x, k.y + 0.6, k.z], 0.5, 1.1);
          o.hit = false;
        }
      }
    }
    {
      const f = mega.geometry.index,
        A = f.array,
        e = cam.matrixWorld.elements,
        lim = cos(Math.min(1.5, Math.atan(Math.tan((cam.fov * PI) / 360) * hypot(1, cam.aspect)) + 0.25));
      let key = '';
      const L = [];
      for (const o of list) {
        if (o.mesh.visible) continue;
        const dx = o.k.x - cx,
          dy = o.k.y + 0.9 - cy,
          dz = o.k.z - cz;
        if (o.d > 14 && -(dx * e[8] + dy * e[9] + dz * e[10]) < lim * hypot(dx, dy, dz)) continue;
        const c = o.d > (low ? 14 : 26) ? 1 : 0;
        L.push([o, c]);
        key += o.k.i + (c ? 'd' : 'n');
      }
      if (key !== mega.userData.key) {
        mega.userData.key = key;
        let n = 0;
        for (const [o, c] of L) {
          const J = c ? o.far.userData.dot : o.far.index.array,
            v = o.v0;
          for (let q = 0; q < J.length; q++) A[n + q] = J[q] + v;
          n += J.length;
        }
        mega.geometry.setDrawRange(0, n);
        f.clearUpdateRanges();
        f.addUpdateRange(0, n);
        f.needsUpdate = n > 0;
      }
      if (!L.length) far = 0;
    }
    if (any && mega.skeleton.boneTexture) mega.skeleton.boneTexture.needsUpdate = true;
    mega.visible = shown && far > 0;
    S.center.set((x0 + x1) / 2 - origin.x, 1, (z0 + z1) / 2 - origin.z);
    S.radius = hypot(x1 - x0, z1 - z0) / 2 + 2;
    for (const q in props)
      if (props[q]) {
        props[q].visible = props[q].count > 0;
        props[q].instanceMatrix.needsUpdate = true;
      }
  }
  const TUCK = new T.Quaternion().setFromUnitVectors(V(0.019, -0.08, 0.03).normalize(), V(0.034, -0.068, -0.036).normalize());
  function pose(o, k, dt, t, P) {
    const B = o.B,
      p = o.p,
      g = p.g,
      v = k.real > 0.12 || k.v > 0.15 ? max(k.v, min(k.real, 6)) : 0,
      a = k.act && k.act.t >= 0 ? k.act : null;
    let want = v > 0.12 ? (k.carry ? 'carry' : null) : a ? a.pose : k.pose;
    const sit = k.pose === 'sit' && !v && !a;
    if (!POSE[want]) {
      p.pose = want === 'talk' && !v ? 'talk' : 'stand';
      want = null;
    } else p.pose = 'stand';
    p.sit = sit;
    p.talking = k.talk > 0;
    const d = hypot(P.x - k.x, P.z - k.z),
      look = atan2(P.x - k.x, P.z - k.z) - k.h;
    p.lookAt = d < 5 && k.mode !== 'slot' ? clamp(atan2(sin(look), cos(look)), -1, 1) : k.mode === 'slot' ? 0 : null;
    g.position.set(k.x, k.y + 0.012 + (sit ? (k.opt?.seat ?? 0.45) - 0.78 : 0), k.z);
    g.rotation.y = k.h;
    const u = v / o.k0,
      sg = mix(min(1.6, u * 1.25), u * 1.6, ss(1.5, 2, u));
    p.step(dt, sg);
    if (v > 0.1 && !sit) {
      o.sv = o.sv ? o.sv + (sg - o.sv) * min(1, dt * 9) : sg;
      stride(B, clamp(u / planted(o.sv), 0.4, 1.5));
    } else o.sv = 0;
    o.t = t;
    o.curl = null;
    o.three = 0;
    o.mouth = o.lids = 0;
    o.rope = null;
    o.haul = o.log = o.mallet = false;
    o.low = k.opt?.low ?? k.i % 3 === 0;
    const id = want === 'carry' ? 'carry' + (v > 0.12) : want;
    if (id !== o.pz) {
      if (!(want === 'salute' && o.pz === 'attention')) {
        o.f = 0;
        o.cur.forEach((c, i) => {
          o.snap[i].q.copy(c.q);
          o.snap[i].p.copy(c.p);
        });
      }
      o.pz = id;
      o.pt = 0;
    } else o.pt += dt;
    o.secs = a?.secs;
    if (want) POSE[want](B, a && want === a.pose ? a.t : o.pt, o, v);
    o.f = min(1, (o.f ?? 1) + dt / 0.26);
    const e = o.f * o.f * (3 - 2 * o.f);
    o.moved.forEach((b, i) => {
      if (e < 1) {
        b.quaternion.slerpQuaternions(o.snap[i].q, q1.copy(b.quaternion), e);
        b.position.lerpVectors(o.snap[i].p, pl.copy(b.position), e);
      }
      o.cur[i].q.copy(b.quaternion);
      o.cur[i].p.copy(b.position);
    });
    if (o.curl)
      for (const j of [0, 1]) {
        o.cv ??= [0.35, 0.35];
        o.cv[j] += (o.curl[j] - o.cv[j]) * min(1, dt * 12);
        B['g' + j].rotation.z = (j ? -1 : 1) * o.cv[j];
      }
    else o.cv = null;
    o.t3 = (o.t3 ?? 0) + ((o.three ?? 0) - (o.t3 ?? 0)) * min(1, dt * 14);
    for (const n of ['knife', 'phone']) B[n].scale.setScalar(1);
    for (const [b, q] of [
      [B.bag, !k.hat],
      [B.hold, !!k.hat],
    ]) {
      b.position.set(0, 0, 0);
      b.quaternion.identity();
      b.scale.setScalar(q ? 1 : 1e-5);
    }
    B.knife.rotation.z = B.g0.rotation.z + 1.9 * o.t3;
    B.phone.quaternion.identity().slerp(TUCK, o.t3);
    if (o.lids) B.lids.rotation.x = max(B.lids.rotation.x, o.lids);
    if (o.mouth) {
      const m = o.mouth;
      B.mouth.position.y = HC - 0.07 - 0.0078 * m;
      B.mouth.position.z = HZ + 0.09 + 0.006 - 0.003 * m;
    }
  }
  return {
    add(k) {
      const o = { k, s: ((k.i * 0.618) % 1) * 6.28, deep: 0.85 + (k.i % 4) * 0.08, d: 99 };
      k.body = o;
      k.k = o.k0 = lookOf(k.i).k;
      list.push(o);
    },
    frame,
    /** All bodies at once, behind the dark screen of the train ride. */ async prepare(breath) {
      for (const o of list)
        if (!o.ready) {
          make(o.k);
          await breath?.();
        }
      if (!mega) gather();
    },
    show(v) {
      if (v === shown) return;
      shown = v;
      if (mega) mega.visible = v;
      for (const q in props) if (props[q]) props[q].visible = v && props[q].count > 0;
      if (!v)
        for (const o of list)
          if (o.mesh?.visible) {
            o.mesh.visible = false;
            ctx.scene.remove(o.p.g);
            o.dirty = true;
          }
    },
    get mega() {
      return mega;
    },
    list,
  };
}
