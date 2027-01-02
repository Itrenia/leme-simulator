// The scouts' den (团部): ground floor of the east wing, below the classroom. A guess: no open source says where the real one is.
// Walls and floor, six patrol corners, knot board, ropes, spars, tents, the locked cage, Leme's desk. Knots are true: every crossing goes over or under as in a real one.
import { Build, canvas, painted } from '../../engine/kit.js';
import { FH, X0, CA, SA } from './dhs_plan.js';
import { closeup } from '../../places/centre/centre_close.js';
const PI = Math.PI,
  sin = Math.sin,
  cos = Math.cos,
  F = 'Archivo, Arial, "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
let sd = 41;
const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647,
  R = (a, b) => a + rnd() * (b - a);
/** The clove hitch below the crossing and the square lashing it leads into, one rope. */
const startLash = (a, r, turns, frap) => {
  const off = a + r * (1 + 2.05 * (turns - 1)) + r * 3.8,
    P = a / r,
    o = clove(P, 2.2)
      .slice(2, -2)
      .map(([x, y, z]) => [y * r, -off - x * r, z * r]),
    L = squareLash(a, r, turns, frap),
    end = L[0],
    R = (P + 2.2) * r;
  [120, 170, 215].forEach((d, i) => {
    const t = (d * Math.PI) / 180,
      k = (i + 1) / 4;
    o.push([R * Math.sin(t), -off + (off + end[1]) * k, R * Math.cos(t)]);
  });
  return [...o, ...L];
};
export const PATROLS = [
  ['Eagle', '鹰', '#3f7a45'],
  ['Lion', '狮', '#d99a26'],
  ['Owl', '猫头鹰', '#69488a'],
  ['Rayfish', '魔鬼鱼', '#2a62a8'],
  ['Seahorse', '海马', '#23858a'],
  ['Tiger', '虎', '#cf5a28'],
];

// ================= knots: middle lines in rope radii, x right, y up, z towards the eye. After z: number of the crossing (for tying by hand), and z when it is done wrong
const flipX = (p) => p.map(([x, y, z, k]) => [-x, y, -z, k, z]);
const clove = (P, w = 2.7) => {
  const o = [
      [0, -13.2, P - 0.4],
      [0, -8, P + 0.4],
    ],
    q = (d, x, up = 0) => {
      const t = (d * PI) / 180;
      o.push([x, (P + 1 + up) * sin(t), (P + 1 + up) * cos(t)]);
    };
  q(-50, 0);
  q(-22, w * 0.3);
  q(8, w * 0.6);
  q(50, w);
  for (const d of [95, 140, 180, 225, 270]) q(d, w * 1.03);
  q(312, w, 0.3);
  q(337, w * 0.52, 1.9);
  q(360, 0, 2.15);
  q(383, -w * 0.52, 1.9);
  q(408, -w, 0.3);
  for (const d of [455, 500, 540, 585, 630]) q(d, -w * 1.03);
  q(670, -w);
  q(712, -w * 0.6);
  q(742, -w * 0.3);
  q(770, 0);
  q(800, 0.1, 0.4);
  o.push([0.3, P + 5, 1.8], [0.6, P + 9, 2.4]);
  return o;
};
const REEF_A = [
  [-19, 1.6, 0],
  [-9, 1.35, 0],
  [-4.3, 1.3, 1, 1],
  [0, 2.3, -1, 2],
  [3, 3.2, 0],
  [4.5, 1.9, 1, 3],
  [4.9, 0, 1],
  [4.5, -1.9, 1, 3],
  [3, -3.2, 0],
  [0, -2.3, -1, 4],
  [-4.3, -1.3, 1, 5],
  [-9, -1.4, 0],
  [-15, -2.6, 0],
];
const BOW = [
  [0, 19, 0],
  [0, 10, -0.2],
  [0, 6.2, -0.5],
  [0, 4.2, 0.4],
  [0.3, 2.4, 2.1],
  [2.3, 1.6, 1.5],
  [3.15, 1.1, 0],
  [2.2, 0.7, -1.7],
  [0, 0.4, -2.2],
  [-2.2, 0, -1.7],
  [-3.15, -0.4, 0],
  [-2.1, -0.9, 1.7],
  [0, -1.5, 2.2],
  [2.3, -2.6, 1.6],
  [4.2, -5.5, 0.2],
  [5.4, -10, 0],
  [3.6, -15, 0],
  [0, -16.8, 0],
  [-3.6, -15, 0],
  [-4.9, -10, 0],
  [-3.2, -5.5, 0],
  [-1.35, -2.9, 0],
  [-1.15, -1.2, 0, 1, 4.6],
  [-1.1, 0.8, 0],
  [-1.8, 3, 0.2],
  [-1.75, 5.2, 0.9, 2, -1.5],
  [0, 6.5, 1.7, 2, -2.6],
  [1.75, 5.2, 0.9, 2, -1.5],
  [1.8, 3, 0.2],
  [1.1, 0.8, 0],
  [1.2, -1.6, 0, 3, 4.6],
  [1.3, -3.6, 0],
  [1.5, -7.4, 0],
];
const BEND_A = [
  [-1.3, -17, 0],
  [-1.2, -8, 0],
  [-1.1, 0.4, 0],
  [-1.85, 3, 0.2],
  [-1.75, 5.2, 0.9],
  [0, 6.5, 1.7],
  [1.75, 5.2, 0.9],
  [1.85, 3, 0.2],
  [1.1, 0.4, 0],
  [1.2, -5, 0],
  [1.6, -10, 0],
];
const BEND_B = [
  [0, 18, 0],
  [0, 10, -0.2],
  [0, 6.2, -0.5, 1, 4.2],
  [0, 4.3, 0.5],
  [0.6, 3, 2.7, 2, -1.2],
  [1.8, 1.9, 4, 2, -2.4],
  [3.2, 0.9, 2.3],
  [3.3, 0.3, 0],
  [2.1, -0.1, -1.8, 3, 3.9],
  [0, -0.3, -2.2, 3, 4.3],
  [-2.1, -0.2, -1.8, 3, 3.9],
  [-3.2, 0.1, 0],
  [-2, 0.5, 1.7],
  [0, 1.1, 2.1],
  [1.7, 2, 2, 4, 6.2],
  [4.4, 3.5, 1.3],
  [9, 5.6, 0.2],
];
/** Square lashing round an upright of radius a (along y, z = 0) and a crossbar (along x, z = 2a) in front of it; metres. */
const squareLash = (a, r, turns = 3, frap = 2) => {
  const o = [],
    h = a + r,
    last = a * 0.72 + (turns - 1) * r * 0.75;
  for (let k = 0; k < turns; k++)
    for (let q = 0; q < 4; q++) {
      const c = a + r * (1 + 2.05 * Math.min(turns - 1, k + q / 5)),
        m = a * 0.72 + k * r * 0.75,
        w = (c + m) / 2,
        e =
          q === 0
            ? [
                [-1, -1],
                [-1, 1],
              ]
            : q === 2
              ? [
                  [1, 1],
                  [1, -1],
                ]
              : null;
      if (e) {
        const x = e[0][0],
          s0 = e[0][1];
        o.push(
          [x * m, s0 * m, a * 0.95],
          [x * w, s0 * h, a * 1.75],
          [x * c, s0 * h * 0.8, 2 * a + h * 0.6],
          [x * c, 0, 2 * a + h],
          [x * c, -s0 * h * 0.8, 2 * a + h * 0.6],
          [x * w, -s0 * h, a * 1.75],
        );
      } else {
        const yy = q === 1 ? 1 : -1,
          x0 = q === 1 ? -1 : 1;
        o.push(
          [x0 * m, yy * m, a * 1.05],
          [x0 * h, yy * w, a * 0.25],
          [x0 * h * 0.8, yy * c, -h * 0.6],
          [0, yy * c, -h],
          [-x0 * h * 0.8, yy * c, -h * 0.6],
          [-x0 * h, yy * w, a * 0.25],
        );
      }
    }
  const f = last * 1.414 + r * 1.8;
  for (let k = 0; k <= frap * 8; k++) {
    const t = -PI * 0.75 - (k * PI) / 4;
    const g = k % 2 ? f * 0.74 : f;
    o.push([g * cos(t), g * sin(t), a - r + (k / (frap * 8)) * 2.1 * r]);
  }
  return o;
};

export default function scoutroom(ctx, T, K) {
  // small things get fewer facets than furniture; on phones they are plain boxes
  const few = (n, r) => (n < 5 ? n : -Math.max(6, Math.ceil(PI / Math.acos(1 - Math.min(0.5, 0.0007 / r)))));
  class Den extends Build {
    towel(...a) {
      this.thin = !ctx.low;
      super.towel(...a);
      this.thin = false;
      return this;
    }
    sheet(c, mx, nu, nv, ...a) {
      return this.thin ? super.sheet(c, mx, 12, 20, ...a) : super.sheet(c, mx, nu, nv, ...a);
    }
    rbox(c, x, yy, z, w, h, d, r = 0.02, ry = 0, rx = 0, rz = 0) {
      const m = Math.max(w, h, d);
      return ctx.low && m < 0.5
        ? super.box(c, x, yy, z, w, h, d, ry, rx, rz)
        : super.rbox(c, x, yy, z, w, h, d, m < 0.2 ? Math.min(r, 0.0118) : r, ry, rx, rz);
    }
    cyl(c, x, yy, z, r, h, r2 = r, n = 12, ...e) {
      return super.cyl(c, x, yy, z, r, h, r2, ctx.low ? Math.min(n, 7) : few(n, Math.max(r, r2)), ...e);
    }
    bar(c, a, b, r, n = 6, r2 = r) {
      return super.bar(c, a, b, r, ctx.low ? Math.min(n, 5) : few(n, Math.max(r, r2)), r2);
    }
    tube(c, p, r, e = {}) {
      const q = typeof r === 'function' ? r(0.5) : r;
      return super.tube(
        c,
        p,
        r,
        q > 0.013 && !ctx.low
          ? e
          : { steps: p.length < 3 ? undefined : (p.length - 1) * (ctx.low ? 2 : 5), ...e, seg: ctx.low ? (q > 0.013 ? 5 : 4) : few(6, q) },
      );
    }
    ball(c, x, yy, z, r, n = 12, ...e) {
      return super.ball(c, x, yy, z, r, ctx.low ? Math.min(n, 8) : few(n, 2.5 * Math.max(...[r].flat())), ...e);
    }
    lathe(c, o, x, yy, z, e = {}) {
      return super.lathe(c, o, x, yy, z, {
        ...e,
        seg: ctx.low ? Math.min(e.seg ?? 14, Math.max(...o.map((q) => q[0])) < 0.06 ? 6 : 8) : few(14, Math.max(...o.map((q) => q[0]))),
      });
    }
  }
  const { low, V } = K,
    U0 = 29.7,
    U1 = 42.4,
    V0 = -20,
    V1 = -9.4,
    y = 0.045,
    top = 3.55,
    UI = U0 + 0.07,
    UE = U1 - 0.12,
    VN = V0 + 0.12,
    VS = V1 - 0.12,
    CU = 36.05,
    CV = -14.7,
    D = [-12.95, -11.25],
    I4 = new T.Matrix4();
  const g = K.room(CU, 0, CV, 36, 3.6),
    seen = () => g.visible,
    rm = ctx.rooms.at(-1);
  ctx.update(() => {
    const c = globalThis.__leme?.camera?.position;
    if (!c) return;
    const a = c.x - X0,
      u = a * CA - c.z * SA,
      v = a * SA + c.z * CA;
    rm.near = u > U1 + 0.5 || (u > U0 + 0.5 && (v < V0 - 0.5 || v > V1 + 0.5)) ? -1 : 36;
  });
  K.scoutroom = {
    door: [U0, -12.1, y],
    inside: (u, v, h = 0) => u > U0 && u < U1 && v > V0 && v < V1 && h > -0.5 && h < FH - 0.3,
    spots: [
      [30.75, -17.2, -PI / 2, 'lash'],
      [30.75, -15.2, 0, 'haul'],
      [32.15, -13.6, 0.4, 'stand'],
      [36.4, -18.05, PI, 'stand'],
      [38.3, -18.05, PI, 'stand'],
      [40.3, -17.6, PI / 2, 'stand'],
      [31.4, -10.7, 0, 'stand'],
      [35.4, -11, 0, 'carry'],
      [36.6, -13.1, -PI / 2, 'atease'],
      [37.4, -16.2, PI / 2, 'attention'],
      [35.2, -15.9, -PI / 2, 'lash'],
      [38.6, -15.4, PI / 2, 'attention'],
    ].map(([u, v, h, pose]) => ({ u, v, y, h, pose: pose === 'atease' ? 'stand' : pose })),
  };
  // ---- what it is made of
  const M = (K.den ??= {
    wall: painted({ roughness: 0.84, wet: false }, 0.42),
    semi: painted({ roughness: 0.42, wet: false }, 0.2),
    metal: painted({ roughness: 0.36, metalness: 0.75, wet: false }, 0.25),
    glow: new T.MeshBasicMaterial({ color: '#fffbf0' }),
  });
  const w = new Den(),
    s = new Den(),
    m = new Den(),
    gl = new Den(),
    lightB = new Den(),
    at =
      (u, v, ry = 0) =>
      (x, yy, z) => [u + x * cos(ry) + z * sin(ry), yy, v - x * sin(ry) + z * cos(ry)];
  const add = (geo, mat, o = {}) => {
    const q = new T.Mesh(K.far(geo), mat);
    q.receiveShadow = true;
    q.castShadow = false;
    Object.assign(q, o);
    g.add(q);
    return q;
  };
  const piece = (b, mat, u, yy, v, h = 0) => {
    const q = b.mesh(mat, false);
    return K.set(q, u, yy, v, h, g);
  };
  // ---- rope: a tube with the twist drawn on it
  const tw = canvas(64, 64, (c) => {
    const im = c.getImageData(0, 0, c.canvas.width, c.canvas.height),
      N = im.width;
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const a = (((i + j) / N) * 3) % 1,
          f = 0.5 + 0.5 * sin(((i + j) / N) * 2 * PI * 27 + 2 * sin(((i - j) / N) * 2 * PI * 2)),
          k = Math.min(1, 0.42 + 0.75 * sin(a * PI) ** 0.7) * (0.88 + 0.12 * f),
          p = (j * N + i) * 4;
        im.data[p] = im.data[p + 1] = im.data[p + 2] = 255 * k;
        im.data[p + 3] = 255;
      }
    c.putImageData(im, 0, 0);
  });
  tw.wrapS = tw.wrapT = T.RepeatWrapping;
  const ropeM = new T.MeshStandardMaterial({ map: tw, bumpMap: tw, bumpScale: 1.6, vertexColors: true, roughness: 0.92 });
  class Rope {
    constructor() {
      this.P = [];
      this.N = [];
      this.T = [];
      this.C = [];
      this.I = [];
    }
    /** pts under matrix mx, radius r; per: steps for each point; dyed: colour of the last 3 cm at both ends */
    line(mx, pts, r, color, { per = low ? 2 : 6, s: S = low ? 5 : 10, closed = false, tip } = {}) {
      const q = pts.map((p) => V(p[0], p[1], p[2]).applyMatrix4(mx)),
        c = new T.CatmullRomCurve3(q, closed, 'centripetal'),
        n = Math.max(2, (pts.length - 1) * per),
        fr = c.computeFrenetFrames(n, closed),
        L = c.getLength(),
        k0 = this.P.length / 3,
        col = new T.Color(color),
        tc = new T.Color(tip ?? color),
        v = V();
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        c.getPointAt(t, v);
        const e = Math.min(t, 1 - t) * L < r * 2.6 && tip,
          cc = e ? tc : col,
          rr = e ? r * 1.06 : r;
        for (let j = 0; j <= S; j++) {
          const a = (j / S) * 2 * PI,
            x = fr.normals[i],
            z = fr.binormals[i],
            ca = cos(a),
            sa = sin(a),
            nx = x.x * ca + z.x * sa,
            ny = x.y * ca + z.y * sa,
            nz = x.z * ca + z.z * sa;
          this.P.push(v.x + nx * rr, v.y + ny * rr, v.z + nz * rr);
          this.N.push(nx, ny, nz);
          this.T.push(j / S, (t * L) / (r * 7));
          this.C.push(cc.r, cc.g, cc.b);
        }
        if (i)
          for (let j = 0; j < S; j++) {
            const a = k0 + (i - 1) * (S + 1) + j,
              b = a + S + 1;
            this.I.push(a, a + 1, b, b, a + 1, b + 1);
          }
      }
      if (!closed)
        for (const [i, d] of [
          [0, -1],
          [n, 1],
        ]) {
          const tn = fr.tangents[i].clone().multiplyScalar(d),
            o = this.P.length / 3;
          c.getPointAt(i / n, v);
          this.P.push(v.x + tn.x * r * 0.3, v.y + tn.y * r * 0.3, v.z + tn.z * r * 0.3);
          this.N.push(tn.x, tn.y, tn.z);
          this.T.push(0.5, 0.17);
          this.C.push(tc.r, tc.g, tc.b);
          for (let j = 0; j <= S; j++) {
            const p = (k0 + i * (S + 1) + j) * 3;
            this.P.push(this.P[p], this.P[p + 1], this.P[p + 2]);
            this.N.push(tn.x, tn.y, tn.z);
            this.T.push(0.5, 0.17);
            this.C.push(tc.r, tc.g, tc.b);
          }
          for (let j = 0; j < S; j++) d > 0 ? this.I.push(o, o + 1 + j, o + 2 + j) : this.I.push(o, o + 2 + j, o + 1 + j);
        }
      return this;
    }
    geo() {
      const q = new T.BufferGeometry();
      for (const [n, a, k] of [
        ['position', this.P, 3],
        ['normal', this.N, 3],
        ['uv', this.T, 2],
        ['color', this.C, 3],
      ])
        q.setAttribute(n, new T.Float32BufferAttribute(a, k));
      q.setIndex(this.I);
      return q;
    }
  }
  const rp = new Rope(),
    at4 = (u, yy, v, ry = 0, rx = 0, rz = 0, k = 1) => Build.at(u, yy, v, ry, rx, rz, k).clone();
  const MANILA = '#d8bd88',
    WHITE = '#efeade',
    BLUE = '#3b78b8',
    RED = '#b8402f',
    ORANGE = '#e07a2c';
  // ---- pictures: two sheets with everything that is printed or drawn
  const quads = () => ({
    P: [],
    N: [],
    T: [],
    I: [],
    W: 1024,
    H: 1024,
    put(rect, f, w0, h0, x0 = 0, y0 = 0, z0 = 0) {
      return this.grid(rect, 1, 1, (a, b) => f(x0 + (a - 0.5) * w0, y0 + b * h0, z0));
    },
    grid([x, yy, ww, hh], nu, nv, fn, both = false) {
      const o = this.P.length / 3,
        p = [];
      for (let i = 0; i <= nu; i++)
        for (let j = 0; j <= nv; j++) {
          const q = fn(i / nu, j / nv);
          p.push(V(...q));
          this.P.push(...q);
          this.T.push((x + 1 + ((ww - 2) * i) / nu) / 1024, 1 - (yy + 1 + (hh - 2) * (1 - j / nv)) / 1024);
        }
      const H = nv + 1,
        id = (i, j) => i * H + j;
      for (let i = 0; i <= nu; i++)
        for (let j = 0; j <= nv; j++) {
          const a = p[id(Math.min(nu, i + 1), j)].clone().sub(p[id(Math.max(0, i - 1), j)]),
            b = p[id(i, Math.min(nv, j + 1))].clone().sub(p[id(i, Math.max(0, j - 1))]);
          a.cross(b).normalize();
          this.N.push(a.x, a.y, a.z);
        }
      const put = (o1, f) => {
        for (let i = 0; i < nu; i++)
          for (let j = 0; j < nv; j++) {
            const a = o1 + id(i, j),
              b = o1 + id(i + 1, j),
              c = b + 1,
              d = a + 1;
            f ? this.I.push(a, c, b, a, d, c) : this.I.push(a, b, c, a, c, d);
          }
      };
      put(o, false);
      if (both) {
        const n = p.length;
        for (let i = 0; i < n * 3; i++) {
          this.P.push(this.P[o * 3 + i]);
          this.N.push(-this.N[o * 3 + i]);
        }
        for (let i = 0; i < n * 2; i++) this.T.push(this.T[o * 2 + i]);
        put(o + n, true);
      }
      return this;
    },
    geo() {
      const q = new T.BufferGeometry();
      q.setAttribute('position', new T.Float32BufferAttribute(this.P, 3));
      q.setAttribute('normal', new T.Float32BufferAttribute(this.N, 3));
      q.setAttribute('uv', new T.Float32BufferAttribute(this.T, 2));
      q.setIndex(this.I);
      return q;
    },
  });
  const A1 = quads(),
    A2 = quads(),
    O1 = low ? A1 : quads(),
    O2 = low ? A2 : quads(),
    dec = quads(),
    txt = (c, t, x, yy, size, color = '#23302c', al = 'left', wt = 700, mw) => {
      c.font = `${wt} ${size}px ${F}`;
      c.fillStyle = color;
      c.textAlign = al;
      c.textBaseline = 'middle';
      c.fillText(t, x, yy, mw);
    };
  const beast = (c, i, x, yy, k, col = '#fbf4e0', dk = '#23231f') => {
    c.save();
    c.translate(x, yy);
    c.scale(k, k);
    c.fillStyle = col;
    c.strokeStyle = dk;
    c.lineJoin = c.lineCap = 'round';
    c.lineWidth = 3;
    const p = (d, f = col) => {
        const q = new Path2D(d);
        c.fillStyle = f;
        c.fill(q);
        c.stroke(q);
      },
      eye = (a, b, r = 4) => {
        c.fillStyle = dk;
        c.beginPath();
        c.arc(a, b, r, 0, 7);
        c.fill();
      };
    const line = (...q) => {
      c.strokeStyle = dk;
      c.beginPath();
      q.forEach(([a, b], k) => (k ? c.lineTo(a, b) : c.moveTo(a, b)));
      c.stroke();
    };
    if (i === 0) {
      p('M-46 48C-54 8 -40 -36 0 -40C28 -42 42 -28 42 -12C32 -6 26 2 24 16C22 32 26 40 32 50Z');
      p('M-50 54C-52 32 -46 18 -38 8L-28 26L-16 10L-4 30L8 16L22 34L34 54Z', '#7d5230');
      p('M36 -28C56 -30 70 -14 60 14C56 4 50 1 36 0C30 -8 30 -20 36 -28Z', '#f1b93a');
      line([2, -28], [28, -20]);
      eye(18, -14, 5);
    }
    if (i === 1) {
      c.fillStyle = '#8f4f22';
      for (let q = 0; q < 12; q++) {
        c.beginPath();
        c.arc(43 * cos((q * PI) / 6), 43 * sin((q * PI) / 6), 14, 0, 7);
        c.fill();
        c.stroke();
      }
      c.beginPath();
      c.arc(0, 0, 45, 0, 7);
      c.fill();
      for (const e of [-1, 1]) p(e < 0 ? 'M-34 -22C-38 -42 -18 -44 -14 -32Z' : 'M34 -22C38 -42 18 -44 14 -32Z', '#f2cf8a');
      p('M-32 -8C-32 -38 32 -38 32 -8C34 18 20 38 0 38C-20 38 -34 18 -32 -8Z', '#f2cf8a');
      p('M-15 14C-15 2 15 2 15 14C15 30 -15 30 -15 14Z');
      p('M-9 3L9 3L0 14Z', dk);
      line([0, 14], [0, 21]);
      for (const e of [-1, 1]) {
        eye(e * 14, -8, 4.6);
        line([e * 7, 17], [e * 24, 14]);
        line([e * 7, 21], [e * 23, 23]);
      }
    }
    if (i === 2) {
      p('M-40 -50C-26 -38 26 -38 40 -50C48 -14 48 52 0 56C-48 52 -48 -14 -40 -50Z', '#a97b4e');
      p('M-24 12C-26 50 26 50 24 12C12 4 -12 4 -24 12Z');
      for (const [a, b] of [
        [-10, 20],
        [2, 20],
        [-15, 30],
        [-4, 30],
        [8, 30],
        [-8, 40],
        [4, 40],
      ])
        line([a, b], [a + 3, b + 5], [a + 6, b]);
      for (const e of [-1, 1]) {
        c.fillStyle = col;
        c.strokeStyle = dk;
        c.beginPath();
        c.arc(e * 18, -14, 18, 0, 7);
        c.fill();
        c.stroke();
        eye(e * 18, -14, 9);
        c.fillStyle = '#fff';
        c.beginPath();
        c.arc(e * 18 + 3, -17, 3, 0, 7);
        c.fill();
      }
      p('M-7 -8L7 -8L0 8Z', '#f1b93a');
    }
    if (i === 3) {
      c.lineWidth = 5;
      c.strokeStyle = dk;
      c.beginPath();
      c.moveTo(0, 24);
      c.bezierCurveTo(4, 40, 16, 44, 8, 62);
      c.stroke();
      c.lineWidth = 3;
      p(
        'M0 -46C8 -46 13 -42 18 -38C36 -30 56 -10 62 8C44 4 26 14 9 30L0 34L-9 30C-26 14 -44 4 -62 8C-56 -10 -36 -30 -18 -38C-13 -42 -8 -46 0 -46Z',
        '#d3e2e8',
      );
      for (const e of [-1, 1]) {
        eye(e * 10, -32, 4);
        for (let q = 0; q < 3; q++) line([e * 9, -14 + q * 7], [e * 17, -16 + q * 7]);
        for (const [a, b] of [
          [30, -12],
          [40, -4],
          [28, 0],
        ]) {
          c.fillStyle = '#8fb0c0';
          c.beginPath();
          c.arc(e * a, b, 3.4, 0, 7);
          c.fill();
        }
      }
    }
    if (i === 4) {
      p('M-13 -10C-34 -16 -38 10 -16 12Z', '#f7dd94');
      p(
        'M-16 -46L-12 -58L-4 -50L4 -60L10 -49C20 -46 24 -40 25 -33L50 -27L49 -17L24 -17C20 -10 15 -5 16 2C34 16 32 44 8 52C-12 58 -30 46 -28 32C-26 18 -6 16 -2 28C0 36 -10 40 -15 34C-16 42 0 46 8 36C16 24 -8 18 -14 2C-18 -12 -12 -18 -12 -26C-22 -30 -22 -40 -16 -46Z',
        '#f1c04a',
      );
      eye(8, -37, 4.4);
      for (const [a, b, d, e] of [
        [-13, -8, 6, -6],
        [-13, 2, 8, 0],
        [-6, 13, 14, 8],
        [4, 22, 24, 18],
        [10, 32, 24, 33],
      ])
        line([a, b], [d, e]);
    }
    if (i === 5) {
      for (const e of [-1, 1]) {
        p(e < 0 ? 'M-46 -18C-54 -48 -26 -54 -16 -38Z' : 'M46 -18C54 -48 26 -54 16 -38Z', '#f3a64a');
      }
      p('M-46 -8C-46 -48 46 -48 46 -8C50 24 26 48 0 48C-26 48 -50 24 -46 -8Z', '#f3a64a');
      p('M-22 22C-24 4 24 4 22 22C22 42 -22 42 -22 22Z');
      p('M-10 6L10 6L0 17Z', '#c0524a');
      line([0, 17], [0, 25]);
      line([-9, 30], [0, 25], [9, 30]);
      const q = (d) => {
        c.fillStyle = dk;
        c.fill(new Path2D(d));
      };
      q('M-4 -38L4 -38L0 -14Z');
      q('M-20 -36L-12 -38L-10 -20Z');
      q('M20 -36L12 -38L10 -20Z');
      for (const e of ['', '-']) {
        const s = e ? 1 : -1,
          z = (a) => a * s;
        q(`M${z(46)} -8L${z(45)} 2L${z(26)} 0Z`);
        q(`M${z(46)} 9L${z(43)} 19L${z(27)} 11Z`);
        q(`M${z(39)} 26L${z(33)} 34L${z(24)} 24Z`);
      }
      for (const e of [-1, 1]) eye(e * 17, -7, 5);
    }
    c.restore();
  };
  const paper = (c, x, yy, ww, hh, col = '#fbf8ec') => {
    c.save();
    c.shadowColor = 'rgba(30,20,10,.35)';
    c.shadowBlur = 5;
    c.shadowOffsetY = 2;
    c.fillStyle = col;
    c.fillRect(x, yy, ww, hh);
    c.restore();
  };
  const art1 = canvas(1024, 1024, (c) => {
    c.fillStyle = '#efe8d6';
    c.fillRect(0, 0, 1024, 1024);
    PATROLS.forEach(([n, zh, col], i) => {
      const x = (i % 3) * 341,
        yy = Math.floor(i / 3) * 200;
      c.fillStyle = col;
      c.fillRect(x, yy, 341, 200);
      c.fillStyle = 'rgba(0,0,0,.13)';
      c.fillRect(x, yy, 26, 200);
      c.strokeStyle = '#f4e9c8';
      c.lineWidth = 7;
      c.beginPath();
      c.moveTo(x + 30, yy + 14);
      c.lineTo(x + 330, yy + 90);
      c.moveTo(x + 330, yy + 110);
      c.lineTo(x + 30, yy + 186);
      c.stroke();
      c.fillStyle = col;
      c.beginPath();
      c.arc(x + 112, yy + 100, 70, 0, 7);
      c.fill();
      beast(c, i, x + 112, yy + 100, 0.98);
      /* name board */ const X = (i % 3) * 341,
        Y = 400 + Math.floor(i / 3) * 80;
      const gr = c.createLinearGradient(0, Y, 0, Y + 80);
      gr.addColorStop(0, '#a87a48');
      gr.addColorStop(1, '#8d6238');
      c.fillStyle = gr;
      c.fillRect(X, Y, 341, 80);
      c.strokeStyle = 'rgba(70,40,15,.35)';
      c.lineWidth = 1.5;
      for (let q = 0; q < 9; q++) {
        c.beginPath();
        c.moveTo(X, Y + 5 + q * 9);
        c.bezierCurveTo(X + 110, Y + 5 + q * 9 + R(-5, 5), X + 220, Y + 5 + q * 9 + R(-5, 5), X + 341, Y + 6 + q * 9);
        c.stroke();
      }
      txt(c, n.toUpperCase(), X + 18, Y + 42, 37, '#fbf0d4', 'left', 800, 200);
      txt(c, zh, X + 324, Y + 41, 34, '#fbf0d4', 'right', 700, 100);
    });
    // duty roster
    c.fillStyle = '#d9d3c2';
    c.fillRect(0, 560, 380, 464);
    paper(c, 12, 570, 356, 444);
    txt(c, 'DUTY ROSTER', 30, 598, 30, '#8a2a22', 'left', 800);
    txt(c, '值日表', 350, 598, 25, '#8a2a22', 'right');
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      jobs = ['Sweep', 'Ropes', 'Lamps', 'Pots', 'Lock up'];
    for (let i = 0; i <= 6; i++) {
      c.fillStyle = '#5f6a63';
      c.fillRect(30, 626 + i * 52, 322, 1.6);
    }
    for (let j = 0; j < 5; j++) txt(c, jobs[j], 92 + j * 53, 648 + 0, 14, '#23302c', 'left', 700, 48);
    days.forEach((d, i) => {
      txt(c, d, 34, 648 + i * 52 + 22, 17);
      for (let j = 0; j < 5; j++) {
        const q = PATROLS[(i + j * 5) % 6];
        c.fillStyle = q[2];
        c.globalAlpha = 0.85;
        c.fillRect(90 + j * 53, 660 + i * 52, 46, 22);
        c.globalAlpha = 1;
        txt(c, q[0], 113 + j * 53, 672 + i * 52, 13, '#fff', 'center', 700, 42);
        if ((i + j * 2) % 4 < 2 && i < 4) {
          c.strokeStyle = '#1d5b38';
          c.lineWidth = 3;
          c.beginPath();
          c.moveTo(100 + j * 53, 688 + i * 52);
          c.lineTo(106 + j * 53, 694 + i * 52);
          c.lineTo(118 + j * 53, 680 + i * 52);
          c.stroke();
        }
      }
    });
    txt(c, 'Swept is not the same as clean.  Leme', 30, 990, 16, '#8a2a22', 'left', 700, 320);
    // points
    c.fillStyle = '#254438';
    c.fillRect(380, 560, 320, 464);
    txt(c, 'PATROL POINTS', 540, 594, 27, '#f5e6b8', 'center', 800);
    PATROLS.forEach((q, i) => {
      const yy = 636 + i * 60;
      beast(c, i, 420, yy + 6, 0.36);
      txt(c, q[0], 452, yy - 3, 20, '#f4f1e4', 'left', 700, 100);
      const v = [61, 58, 47, 63, 52, 55][i];
      for (let k = 0; k < Math.round(v / 5); k++) {
        c.strokeStyle = '#f0e9d2';
        c.lineWidth = 2.4;
        const x = 452 + Math.floor(k / 5) * 34 + (k % 5) * 5.5;
        c.beginPath();
        if (k % 5 === 4) {
          c.moveTo(x - 26, yy + 25);
          c.lineTo(x - 2, yy + 13);
        } else {
          c.moveTo(x, yy + 11);
          c.lineTo(x + 1, yy + 27);
        }
        c.stroke();
      }
      txt(c, String(v), 676, yy + 6, 28, '#f5cf6a', 'right', 800);
    });
    // small sheets
    const N = [
      ['Camp list', ['Mess tin', 'Poncho', 'Torch', 'Extra socks', 'Extra extra socks']],
      ['Saturday', ['0800 fall in', '0815 stores', '0900 build', '1200 lunch', '1300 rebuild']],
      ['Ropes', ['Dry it first', 'Coil it', 'Hang it', 'Then go home']],
      ['Star map', []],
      ['First aid', ['Stop. Look.', 'Tell a leader', 'Raise, cool, cover']],
      ['Lost', ['One left boot,', 'size 38. It has', 'been a week.']],
    ];
    N.forEach(([t, L], i) => {
      const x = 706 + (i % 2) * 160,
        yy = 566 + Math.floor(i / 2) * 154;
      paper(c, x, yy, 146, 140, ['#fbf8ec', '#fdf0b4', '#e3eef2', '#1f3350', '#fbf8ec', '#f6d8cc'][i]);
      txt(c, t, x + 12, yy + 20, 19, i === 3 ? '#f5e6b8' : '#8a2a22', 'left', 800);
      L.forEach((l, k) => txt(c, l, x + 12, yy + 45 + k * 19, 14.5, '#23302c', 'left', 600, 126));
      if (i === 3) {
        c.fillStyle = '#fff';
        const S = [
          [30, 60],
          [52, 52],
          [70, 66],
          [92, 62],
          [100, 86],
          [126, 92],
          [118, 116],
          [44, 110],
          [60, 124],
        ];
        c.strokeStyle = 'rgba(255,255,255,.5)';
        c.lineWidth = 1;
        c.beginPath();
        S.slice(0, 7).forEach((p, k) => (k ? c.lineTo(x + p[0], yy + p[1]) : c.moveTo(x + p[0], yy + p[1])));
        c.stroke();
        for (const p of S) {
          c.beginPath();
          c.arc(x + p[0], yy + p[1], 3, 0, 7);
          c.fill();
        }
      }
      c.fillStyle = ['#c8402f', '#2f6fa8', '#d9a22a'][i % 3];
      c.beginPath();
      c.arc(x + 73, yy + 5, 5, 0, 7);
      c.fill();
    });
  });
  const group = (c, x, yy, ww, hh, rows, back, seedN) => {
    sd = seedN;
    c.save();
    c.beginPath();
    c.rect(x, yy, ww, hh);
    c.clip();
    const sk = c.createLinearGradient(0, yy, 0, yy + hh);
    sk.addColorStop(0, back[0]);
    sk.addColorStop(0.55, back[1]);
    sk.addColorStop(0.56, back[2]);
    sk.addColorStop(1, back[3]);
    c.fillStyle = sk;
    c.fillRect(x, yy, ww, hh);
    if (back[4] === 'camp') {
      c.strokeStyle = '#6b4b2c';
      c.lineWidth = 6;
      for (const e of [0.22, 0.78]) {
        c.beginPath();
        c.moveTo(x + ww * e - 34, yy + hh * 0.6);
        c.lineTo(x + ww * e, yy + 16);
        c.lineTo(x + ww * e + 34, yy + hh * 0.6);
        c.stroke();
      }
      c.beginPath();
      c.moveTo(x + ww * 0.18, yy + 34);
      c.lineTo(x + ww * 0.82, yy + 34);
      c.moveTo(x + ww * 0.19, yy + 62);
      c.lineTo(x + ww * 0.81, yy + 62);
      c.stroke();
    } else if (back[4] === 'hall') {
      c.fillStyle = '#d8d0be';
      c.fillRect(x, yy + 20, ww, hh * 0.44);
      c.fillStyle = '#7f98a6';
      for (let i = 0; i < 9; i++) c.fillRect(x + 14 + (i * ww) / 9, yy + 40, ww / 9 - 20, 46);
    } else {
      c.fillStyle = '#6d8f56';
      for (let i = 0; i < 9; i++) {
        c.beginPath();
        c.arc(x + (i * ww) / 8, yy + hh * 0.5, 34 + ((i * 37) % 20), 0, 7);
        c.fill();
      }
    }
    const H = hh * 0.5;
    rows.forEach((n, r) => {
      const Y = yy + hh * (0.4 + r * 0.17);
      for (let i = 0; i < n; i++) {
        const X = x + ww / 2 + (i - (n - 1) / 2) * Math.min(ww / (n + 0.6), H * 0.44) + R(-2, 2),
          k = (H / 150) * (1 + r * 0.05),
          dy = R(-5, 5),
          sk2 = ['#c98f63', '#e3b48c', '#a8714a', '#d9a47a', '#8d5c3c'][Math.floor(R(0, 5))];
        c.save();
        c.translate(X, Y + dy);
        c.scale(k, k);
        c.fillStyle = '#1d3d33';
        c.fillRect(-17, 66, 34, 60);
        c.fillStyle = '#e3eae8';
        c.beginPath();
        c.roundRect(-27, 20, 54, 56, 14);
        c.fill();
        c.fillStyle = 'rgba(60,80,80,.28)';
        c.fillRect(-1, 30, 2, 44);
        c.fillRect(-18, 38, 13, 11);
        c.fillRect(6, 38, 13, 11);
        c.fillStyle = sk2;
        c.fillRect(-32, 42, 9, 30);
        c.fillRect(23, 42, 9, 30);
        c.fillStyle = '#c4232c';
        c.strokeStyle = '#fbfaf4';
        c.lineWidth = 3;
        c.lineJoin = 'round';
        c.beginPath();
        c.moveTo(-15, 18);
        c.lineTo(15, 18);
        c.lineTo(0, 46);
        c.closePath();
        c.stroke();
        c.fill();
        c.fillStyle = sk2;
        c.beginPath();
        c.ellipse(0, 0, 15, 18, 0, 0, 7);
        c.fill();
        c.fillStyle = '#23231f';
        for (const e of [-5.5, 5.5]) {
          c.beginPath();
          c.arc(e, 0, 1.9, 0, 7);
          c.fill();
        }
        c.strokeStyle = '#7a3f30';
        c.lineWidth = 1.8;
        c.beginPath();
        c.arc(0, 5, 5, 0.25, PI - 0.25);
        c.stroke();
        c.fillStyle = '#2b5136';
        c.beginPath();
        c.ellipse(R(-2, 2), -13, 18, 9, -0.16, 0, 7);
        c.fill();
        c.fillRect(-15, -12, 30, 5);
        c.restore();
      }
    });
    c.fillStyle = 'rgba(200,150,70,.14)';
    c.fillRect(x, yy, ww, hh);
    c.restore();
  };
  const art2 = canvas(1024, 1024, (c) => {
    c.fillStyle = '#efe8d6';
    c.fillRect(0, 0, 1024, 1024);
    group(c, 0, 0, 512, 300, [9, 10, 8], ['#a9cbe0', '#dfe8e2', '#8fa86a', '#7d9658', 'camp'], 77);
    group(c, 512, 0, 512, 300, [11, 12], ['#cfdbe0', '#e6e2d2', '#b9b1a0', '#a79f8e', 'hall'], 1234);
    group(c, 0, 300, 340, 240, [5], ['#b7d1dc', '#dfe6da', '#7f9a5c', '#6e8a4e', 'trees'], 991);
    group(c, 340, 300, 340, 240, [6, 5], ['#f0c089', '#f2d9ae', '#8c8258', '#6f6844', 'camp'], 4321);
    group(c, 680, 300, 344, 240, [3], ['#9cc0d4', '#d6e2dc', '#c2a97a', '#ad9466', 'trees'], 202);
    // camp map with height lines
    c.save();
    c.beginPath();
    c.rect(0, 540, 512, 484);
    c.clip();
    c.fillStyle = '#e4e8c8';
    c.fillRect(0, 540, 512, 484);
    c.fillStyle = '#c4d8a2';
    c.beginPath();
    c.ellipse(170, 740, 190, 150, 0.4, 0, 7);
    c.fill();
    for (const [cx, cy, n, sq] of [
      [165, 740, 8, 1.7],
      [390, 850, 5, 2.4],
      [400, 640, 4, 0.6],
    ])
      for (let k = 1; k <= n; k++) {
        c.strokeStyle = k % 4 ? 'rgba(160,100,50,.65)' : 'rgba(140,80,35,.95)';
        c.lineWidth = k % 4 ? 1.4 : 2.6;
        c.beginPath();
        for (let i = 0; i <= 60; i++) {
          const a = (i / 60) * 2 * PI,
            r = k * 21 * (1 + 0.16 * sin(a * 3 + sq) + 0.09 * sin(a * 5 + k * 0.3));
          i ? c.lineTo(cx + cos(a) * r * 1.15, cy + sin(a) * r) : c.moveTo(cx + cos(a) * r * 1.15, cy + sin(a) * r);
        }
        c.stroke();
      }
    c.strokeStyle = '#4f97c4';
    c.lineWidth = 9;
    c.beginPath();
    c.moveTo(300, 530);
    c.bezierCurveTo(250, 640, 380, 720, 300, 830);
    c.bezierCurveTo(270, 900, 330, 960, 300, 1030);
    c.stroke();
    c.setLineDash([12, 8]);
    c.strokeStyle = '#a5352a';
    c.lineWidth = 3.4;
    c.beginPath();
    c.moveTo(20, 1000);
    c.bezierCurveTo(90, 900, 210, 940, 250, 830);
    c.bezierCurveTo(330, 780, 420, 760, 490, 700);
    c.stroke();
    c.setLineDash([]);
    c.strokeStyle = 'rgba(40,70,110,.35)';
    c.lineWidth = 1;
    for (let i = 1; i < 6; i++) {
      c.beginPath();
      c.moveTo(i * 86, 540);
      c.lineTo(i * 86, 1024);
      c.moveTo(0, 540 + i * 82);
      c.lineTo(512, 540 + i * 82);
      c.stroke();
    }
    for (const [a, b] of [
      [118, 905],
      [146, 918],
      [98, 930],
    ]) {
      c.fillStyle = '#23302c';
      c.beginPath();
      c.moveTo(a, b - 16);
      c.lineTo(a + 13, b + 6);
      c.lineTo(a - 13, b + 6);
      c.fill();
    }
    txt(c, '312', 168, 738, 18, '#7a4a20', 'center');
    c.fillStyle = 'rgba(250,248,236,.93)';
    c.fillRect(14, 552, 232, 64);
    txt(c, 'CAMP RIMBA', 26, 574, 25, '#23302c', 'left', 800);
    txt(c, 'Sheet 4, 1 : 10 000', 26, 600, 15, '#23302c', 'left', 600);
    c.strokeStyle = '#23302c';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(478, 618);
    c.lineTo(478, 566);
    c.lineTo(468, 584);
    c.moveTo(478, 566);
    c.lineTo(488, 584);
    c.stroke();
    txt(c, 'N', 478, 554, 17, '#23302c', 'center', 800);
    c.strokeStyle = 'rgba(90,70,40,.25)';
    c.lineWidth = 2;
    for (const x of [128, 256, 384]) {
      c.beginPath();
      c.moveTo(x, 540);
      c.lineTo(x, 1024);
      c.stroke();
    }
    c.restore();
    // how the camp is laid out
    c.fillStyle = '#f7f2e2';
    c.fillRect(512, 540, 512, 340);
    txt(c, 'CAMP LAYOUT', 530, 566, 23, '#8a2a22', 'left', 800);
    txt(c, 'Up wind, up hill, up at six', 1006, 566, 15, '#23302c', 'right', 600);
    PATROLS.forEach((q, i) => {
      const x = 560 + i * 82,
        yy = 690 - Math.abs(i - 2.5) * 16;
      c.fillStyle = q[2];
      c.beginPath();
      c.moveTo(x, yy - 44);
      c.lineTo(x + 30, yy);
      c.lineTo(x - 30, yy);
      c.fill();
      c.fillStyle = '#f7f2e2';
      c.beginPath();
      c.moveTo(x, yy - 24);
      c.lineTo(x + 8, yy);
      c.lineTo(x - 8, yy);
      c.fill();
      txt(c, q[0], x, yy + 15, 14, '#23302c', 'center', 700, 78);
    });
    c.strokeStyle = '#23302c';
    c.lineWidth = 2.6;
    c.strokeRect(700, 770, 130, 56);
    txt(c, 'Gateway', 765, 798, 16, '#23302c', 'center');
    c.beginPath();
    c.arc(610, 796, 24, 0, 7);
    c.stroke();
    txt(c, 'Fire', 610, 796, 15, '#8a2a22', 'center');
    c.strokeRect(880, 776, 76, 46);
    txt(c, 'Kitchen', 918, 799, 15, '#23302c', 'center', 700, 70);
    txt(c, 'Leme sleeps here. Quiet.', 765, 856, 15, '#8a2a22', 'center', 600);
    // labels, plates
    ['Reef knot', 'Clove hitch', 'Bowline', 'Sheet bend', 'Square lashing', 'Your turn'].forEach((t, i) => {
      const x = 512 + (i % 3) * 170,
        yy = 880 + Math.floor(i / 3) * 44;
      c.fillStyle = i === 5 ? '#b0392c' : '#f4efe0';
      c.fillRect(x, yy, 170, 44);
      txt(c, t, x + 85, yy + 23, 22, i === 5 ? '#fff' : '#23302c', 'center', 800, 156);
    });
    c.fillStyle = '#22443a';
    c.fillRect(512, 968, 340, 56);
    txt(c, 'SCOUTS  团部', 682, 998, 35, '#f5e6b8', 'center', 800);
    c.fillStyle = '#b98f4a';
    c.fillRect(852, 968, 86, 26);
    c.fillStyle = '#23231f';
    c.fillRect(854, 970, 82, 22);
    txt(c, 'LEME', 895, 982, 19, '#f0d28a', 'center', 800);
    c.fillStyle = '#b0392c';
    c.fillRect(852, 994, 172, 30);
    txt(c, '工具  ASK LEME FIRST', 938, 1010, 15, '#fff', 'center', 800);
    c.fillStyle = '#5a3a20';
    c.fillRect(938, 968, 86, 26);
  });
  const paperM = (map, rough = 0.7) => new T.MeshStandardMaterial({ map, roughness: rough });
  // ---- dirt: feet, corners, shadows under the furniture, scuffs on the walls
  const FX = 1024 / (U1 - U0),
    px = (u) => (u - U0) * FX,
    py = (v) => (v - V0) * FX,
    FHp = Math.round((V1 - V0) * FX),
    AO = [];
  const ao = (u, v, wu, wv, a = 0.5, blur = 0.13) => AO.push([u, v, wu, wv, a, blur]);

  // ================= shell
  const WALL = '#ece6d4',
    DADO = '#7f9c8c',
    TRIM = '#5d7a6c',
    BR = '#8d6238';
  w.surface('terrazzo')
    .box('#b3aa98', CU, 0, CV, U1 - U0, y, V1 - V0, 0, 0, 0, 0)
    .surface();
  const roof = new Den()
      .surface('concrete')
      .box('#f0ede3', CU, top, CV, U1 - U0, 0.1, V1 - V0, 0, 0, 0, 0)
      .surface(),
    roofM = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, emissive: '#fff1da', emissiveIntensity: 0 }),
    night = [];
  (ctx.onNight ??= []).push((n) => {
    roofM.emissiveIntensity = 0.3 * n;
    for (const q of night) q.emissiveIntensity = 0.5 * n;
  });
  const wallN = (x0, x1, zf, out) => {
    const c = (x0 + x1) / 2,
      l = x1 - x0;
    w.surface('plaster')
      .box(WALL, c, 0, zf - out * 0.06, l, top, 0.12, 0, 0, 0, 0)
      .surface('plastic')
      .box(DADO, c, y, zf + out * 0.003, l, 1.15, 0.012, 0, 0, 0, 0)
      .box(TRIM, c, y + 1.15, zf + out * 0.005, l, 0.025, 0.016, 0, 0, 0, 0)
      .box('#4a4f4b', c, y, zf + out * 0.007, l, 0.1, 0.02, 0, 0, 0, 0)
      .surface();
  };
  wallN(U0, U1, VN, 1);
  wallN(U0, U1, VS, -1);
  // to the outside: a wall with a high band of louvred frosted glass over the shelves and in the cage
  const WY = [1.98, 2.72],
    sideE = (v0, v1, y0, h, c = WALL) =>
      w
        .surface('plaster')
        .box(c, UE + 0.06, y0, (v0 + v1) / 2, 0.12, h, v1 - v0, 0, 0, 0, 0)
        .surface(),
    WIN = [
      [-19.6, -15.75],
      [-12.1, -9.85],
    ];
  sideE(V0, V1, 0, WY[0]);
  sideE(V0, V1, WY[1], top - WY[1]);
  {
    let a = V0;
    for (const [p, q] of [...WIN, [V1, V1]]) {
      if (p > a) sideE(a, p, WY[0], WY[1] - WY[0]);
      a = q;
    }
  }
  w.surface('plastic')
    .box(DADO, UE - 0.003, y, CV, 0.012, 1.15, V1 - V0, 0, 0, 0, 0)
    .box(TRIM, UE - 0.005, y + 1.15, CV, 0.016, 0.025, V1 - V0, 0, 0, 0, 0)
    .box('#4a4f4b', UE - 0.007, y, CV, 0.02, 0.1, V1 - V0, 0, 0, 0, 0)
    .surface();
  const pane = new Den(),
    paneM = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, emissive: '#dfeef0', emissiveIntensity: 0.5 });
  (ctx.onNight ??= []).push((n) => {
    paneM.emissiveIntensity = 0.5 * (1 - n) + 0.03;
  });
  for (const [a, b] of WIN) {
    const n = Math.round((b - a) / 0.62),
      st = (b - a) / n,
      U = UE + 0.05;
    for (let i = 0; i <= n; i++) s.box('#dfe3df', U, WY[0], a + i * st, 0.1, WY[1] - WY[0], 0.045);
    s.box('#dfe3df', U, WY[0] - 0.01, (a + b) / 2, 0.12, 0.05, b - a + 0.04).box(
      '#dfe3df',
      U,
      WY[1] - 0.04,
      (a + b) / 2,
      0.12,
      0.05,
      b - a + 0.04,
    );
    for (let i = 0; i < n; i++)
      for (let k = 0; k < 5; k++)
        pane.box(
          k % 3 === i % 3 ? '#c8d8d8' : '#d3e0de',
          U,
          WY[0] + 0.03 + k * 0.133,
          a + (i + 0.5) * st,
          0.012,
          0.142,
          st - 0.05,
          0,
          0,
          0.32,
          0,
        );
  }
  // to the gallery: vents under the ceiling, door. The outer skin glows at night like the walls beside it
  const skin = new Den().surface('plaster'),
    skinN = { value: 0 },
    skinM = painted({ roughness: 0.82 }, 0.28);
  {
    const was = skinM.onBeforeCompile;
    skinM.emissive = new T.Color('#ffdba6');
    skinM.onBeforeCompile = (q, r) => {
      was?.call(skinM, q, r);
      q.uniforms.uSkin = skinN;
      q.fragmentShader = q.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uSkin;')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= diffuseColor.rgb * uSkin * 0.42;');
    };
    skinM.customProgramCacheKey = () => 'dhsdenskin';
    (ctx.onNight ??= []).push((n) => {
      skinN.value = Math.min(1, Math.max(0, (n - 0.25) * 2));
    });
  }
  {
    const X = U0,
      vent = [
        [V0 + 0.35, D[0] - 0.35],
        [D[1] + 0.3, V1 - 0.3],
      ],
      bx = (v0, v1, y0, y1) =>
        w
          .surface('plaster')
          .box(WALL, X, y0, (v0 + v1) / 2, 0.14, y1 - y0, v1 - v0, 0, 0, 0, 0)
          .surface() && skin.box('#eceae2', X - 0.072, y0, (v0 + v1) / 2, 0.006, y1 - y0, v1 - v0, 0, 0, 0, 0);
    skin.box('#eceae2', X - 0.115, FH - 0.1, (V0 + V1) / 2, 0.09, 0.1, V1 - V0, 0, 0, 0, 0);
    for (const [p, q] of [
      [V0, D[0] - 0.04],
      [D[1] + 0.04, V1],
    ])
      skin.box('#77797a', X - 0.115, 0, (p + q) / 2, 0.09, 0.09, q - p, 0, 0, 0, 0);
    bx(V0, D[0], 0, 2.62);
    bx(D[1], V1, 0, 2.62);
    bx(D[0], D[1], 2.2, 2.62);
    bx(V0, V1, 3.16, FH - 0.02);
    let a = V0;
    for (const [p, q] of [...vent, [V1, V1]]) {
      if (p > a) bx(a, p, 2.62, 3.16);
      a = q;
    }
    for (const [p, q] of vent) {
      const n = Math.max(1, Math.round((q - p) / 0.95));
      for (let i = 0; i <= n; i++) s.box('#24282a', X, 2.62, p + ((q - p) * i) / n, 0.1, 0.54, 0.04);
      for (let k = 0; k < 6; k++) s.box('#2c3133', X, 2.645 + k * 0.086, (p + q) / 2, 0.095, 0.012, q - p, 0, 0, 0.55, 0);
    }
    for (const [p, q] of [
      [V0, D[0] - 0.05],
      [D[1] + 0.05, V1],
    ])
      w.surface('plastic')
        .box(DADO, UI + 0.003, y, (p + q) / 2, 0.012, 1.15, q - p, 0, 0, 0, 0)
        .box(TRIM, UI + 0.005, y + 1.15, (p + q) / 2, 0.016, 0.025, q - p, 0, 0, 0, 0)
        .box('#4a4f4b', UI + 0.007, y, (p + q) / 2, 0.02, 0.1, q - p, 0, 0, 0, 0)
        .surface();
    for (const v of D) s.box('#5a191d', X, 0.03, v + (v < -12 ? -0.015 : 0.015), 0.19, 2.2, 0.05);
    s.box('#5a191d', X, 2.19, -12.1, 0.19, 0.055, D[1] - D[0] + 0.1);
    w.box('#8f887a', X - 0.02, 0, -12.1, 0.24, y + 0.004, D[1] - D[0], 0, 0, 0, 0);
    O2.put([512, 968, 340, 56], at(X - 0.105, -12.1, -PI / 2), 1.5, 0.25, 0, 2.32);
    s.box('#1c332b', X - 0.087, 2.3, -12.1, 0.03, 0.29, 1.54);
    m.box('#b4bcbc', UI + 0.02, y + 0.001, -12.1, 0.09, 0.006, 1.68, 0, 0, 0, 0);
  }
  for (const u of [33.85, 38.1]) {
    w.surface('plaster').box('#efebe0', u, top - 0.3, CV, 0.3, 0.32, V1 - V0 - 0.22, 0, 0, 0, 0.012);
    w.box('#e6e0cd', u, 0, VS - 0.1, 0.3, top, 0.2, 0, 0, 0, 0.012);
    w.surface();
    K.box(u - 0.15, u + 0.15, VS - 0.2, V1, 0, top);
  }
  for (const u of [31.8, 36, 40.2])
    s.surface('plastic')
      .box('#e8e8e0', u, top - 0.016, CV, 0.03, 0.02, V1 - V0 - 0.3)
      .surface();
  // ---- light
  const TUBE = [
    [31.8, -17.4],
    [36, -17.4],
    [40.2, -17.4],
    [31.8, -12.2],
    [36, -12.2],
    [40.3, -13.2],
    [40.3, -10.9],
  ];
  for (const [u, v] of TUBE) {
    s.box('#e9eae4', u, top - 0.055, v, 1.28, 0.05, 0.09);
    for (const e of [-1, 1]) s.box('#dcdcd4', u + e * 0.61, top - 0.105, v, 0.035, 0.055, 0.045);
    lightB.cyl('#fff', u, top - 0.09 - 0.592, v, 0.0135, 1.184, 0.0135, low ? 8 : 16, 0, 0, PI / 2);
  }
  const litM = M.glow;
  for (const [u, v] of [
    [31.8, -16.6],
    [36, -16.6],
    [40.2, -16.4],
    [32, -12.4],
    [36.6, -12.6],
    [40.3, -11.6],
  ])
    K.lamp(u, top - 0.55, v, 11, 8, '#fff3df', 0.72);
  // ---- fans that turn
  const FAN = [];
  for (const [i, u, v] of [
    [0, 31.8, -14.8],
    [1, 36, -14.8],
    [2, 40.2, -15.3],
  ]) {
    m.cyl('#d4d8d6', u, top - 0.42, v, 0.012, 0.42, 0.012, 10);
    s.lathe(
      '#e4e5df',
      [
        [0, 0],
        [0.05, 0],
        [0.06, 0.05],
        [0.02, 0.07],
      ],
      u,
      top - 0.07,
      v,
      { seg: 16 },
    );
    const b = new Den().lathe(
      '#e4e5df',
      [
        [0, -0.1],
        [0.07, -0.098],
        [0.12, -0.07],
        [0.125, -0.02],
        [0.08, 0.02],
        [0.03, 0.035],
        [0, 0.035],
      ],
      0,
      0,
      0,
      { seg: low ? 14 : 36 },
    );
    for (let k = 0; k < 3; k++) {
      const mx = Build.at(0, 0, 0, (k * 2 * PI) / 3).clone();
      b.sheet(
        '#dfe0d8',
        mx,
        low ? 4 : 10,
        3,
        (a, q, o) => {
          const x = 0.15 + a * 0.5,
            wd = (0.055 + 0.02 * sin(a * PI)) * (a > 0.93 ? 1 - (a - 0.93) * 6 : 1);
          o.set(x, -0.03 + (q - 0.5) * 0.045, (q - 0.5) * 2 * wd);
        },
        { both: true },
      );
      b.box('#9aa09c', 0.14 * cos((k * 2 * PI) / 3), -0.045, -0.14 * sin((k * 2 * PI) / 3), 0.1, 0.012, 0.035, (k * 2 * PI) / 3);
    }
    const q = piece(b, M.semi, u, top - 0.42, v);
    q.userData.live = true;
    FAN.push([q, [7.4, 6.1, 6.8][i]]);
  }
  let fanOn = 1,
    fanV = 1;
  ctx.update((dt) => {
    if (!seen()) return;
    fanV += (fanOn - fanV) * Math.min(1, dt * 0.8);
    for (const [q, sp] of FAN) q.rotation.y += dt * sp * fanV;
  });

  // ================= six patrol corners on the north wall
  const BW = 1.93,
    B0 = UI + 0.12,
    bagC = ['#5d6b3c', '#2f4a63', '#7a3a30', '#3a3f3e', '#6b5a36', '#42604a'];
  const lashAt = (mx, a = 0.032, r = 0.0045) => {
      if (low) return;
      rp.line(mx, startLash(a, r, 3, 1), r, MANILA, { per: 2, s: 4 });
    },
    bamboo = (b, p, q, r, n = 5) => {
      b.bar('#b7a35a', p, q, r, low ? 7 : 14, r * 0.94);
      const d = [0, 1, 2].map((k) => q[k] - p[k]),
        L = Math.hypot(...d);
      for (let i = 1; i < n; i++) {
        const t = i / n + 0.03 * sin(i * 5),
          c = d.map((k, j) => p[j] + k * t),
          e = d.map((k, j) => c[j] + (k / L) * 0.012);
        b.bar('#93803f', c, e, r * 1.13, low ? 7 : 14);
      }
      for (const [c, k] of [
        [p, -1],
        [q, 1],
      ]) {
        const e = d.map((x, j) => c[j] + (x / L) * 0.004 * k);
        b.bar('#d8c98c', c, e, r * 0.93, low ? 7 : 14, 0.004);
      }
    };
  for (let i = 0; i <= 6; i++) {
    const u = B0 + i * BW - (i ? 0.03 : -0.0) + (i === 6 ? 0 : 0),
      z1 = VN + 0.98,
      z0 = VN + 0.08;
    for (const z of [z0, z1]) {
      bamboo(s, [u, y, z], [u, z === z1 ? 2.42 : 2.2, z], 0.032);
      w.cyl('#3b3f3c', u, y, z, 0.04, 0.03, 0.038, low ? 8 : 20);
    }
    for (const yy of [0.52, 1.35, 2.08]) {
      bamboo(s, [u + 0.06, yy, z0 - 0.06], [u + 0.06, yy, z1 + 0.09], 0.031, 4);
      lashAt(at4(u, yy, z1, PI / 2), 0.03);
      if (!low) rp.line(at4(u, yy, z0, PI / 2), squareLash(0.03, 0.0045, 3, 1), 0.0045, MANILA, { per: 2, s: 3 });
    }
    K.box(u - 0.05, u + 0.1, VN, z1 + 0.06, 0, 2.2);
    ao(u + 0.02, z1, 0.09, 0.09, 0.55, 0.05);
  }
  const packB = (c, b) =>
      b
        .surface('fabric')
        .rbox(c, 0, 0, 0, 0.32, 0.44, 0.19, 0.049)
        .rbox(c, 0, 0.06, 0.12, 0.23, 0.2, 0.09, 0.035)
        .rbox(c, 0, 0.34, 0.015, 0.33, 0.13, 0.22, 0.049)
        .rbox(c, -0.185, 0.08, 0, 0.07, 0.2, 0.13, 0.03)
        .rbox(c, 0.185, 0.08, 0, 0.07, 0.2, 0.13, 0.03)
        .surface('plastic')
        .box('#22252a', -0.08, 0.13, 0.168, 0.022, 0.12, 0.006)
        .box('#22252a', 0.08, 0.13, 0.168, 0.022, 0.12, 0.006)
        .surface(),
    PACK = bagC.map((c) => packB(c, new Den()));
  const boot = new Den()
    .surface('plastic')
    .rbox('#1d1c1b', 0, 0.012, 0.03, 0.095, 0.075, 0.26, 0.032)
    .rbox('#1d1c1b', 0, 0.05, -0.055, 0.088, 0.14, 0.11, 0.03)
    .box('#3a332c', 0, 0, 0.03, 0.1, 0.018, 0.275, 0, 0, 0, 0.006)
    .surface();
  {
    const b = new Den();
    for (const e of [-0.06, 0.06]) b.copy(boot, e, 0, 0, e);
    boot.pair = b;
  }
  const mess = new Den()
      .surface('brushed')
      .rbox('#b9bdbb', 0, 0, 0, 0.19, 0.055, 0.13, 0.026)
      .rbox('#c6c9c7', 0, 0.05, 0, 0.198, 0.026, 0.138, 0.012)
      .box('#9b9f9d', 0.107, 0.018, 0, 0.006, 0.045, 0.022)
      .box('#9b9f9d', 0.03, 0.079, 0, 0.15, 0.005, 0.02)
      .surface(),
    billy = (h = 0.14, r = 0.085, c = '#8f9391') =>
      new Den()
        .surface('brushed')
        .lathe(
          c,
          [
            [0, 0],
            [r * 0.94, 0],
            [r, 0.012],
            [r, h],
            [r * 1.05, h + 0.004],
            [r * 0.97, h],
            [r * 0.95, 0.01],
            [0, 0.008],
          ],
          0,
          0,
          0,
          { seg: low ? 12 : 32 },
        )
        .lathe(
          c,
          [
            [r * 1.03, h + 0.003],
            [r * 0.98, h + 0.014],
            [0.02, h + 0.024],
            [0.02, h + 0.04],
            [0, h + 0.044],
          ],
          0,
          0,
          0,
          { seg: low ? 12 : 32 },
        )
        .tube(
          '#6f7472',
          [
            [-r, h - 0.015, 0],
            [-r * 0.9, h + 0.035, 0.05],
            [0, h + 0.05, 0.075],
            [r * 0.9, h + 0.035, 0.05],
            [r, h - 0.015, 0],
          ],
          0.003,
        )
        .surface();
  const BILLY = [billy(), billy(0.19, 0.12, '#7a7e7b'), billy(0.24, 0.15, '#6a6e6b')];
  PATROLS.forEach(([name, , col], i) => {
    const u = B0 + (i + 0.5) * BW + 0.03,
      f = at(u, VN),
      P = new Den(),
      Z = 0,
      tc = new T.Color(col),
      dk = '#' + tc.clone().multiplyScalar(0.62).getHexString(),
      lt = '#' + tc.clone().lerp(new T.Color('#f3ead2'), 0.72).getHexString();
    // panel, name board, papers
    P.surface('plywood')
      .box('#c39a63', 0, 1.0, 0.02, 1.62, 1.02, 0.02)
      .surface('fabric')
      .box(lt, 0, 1.05, 0.032, 1.52, 0.92, 0.008, 0, 0, 0, 0)
      .surface('timber');
    for (const e of [-1, 1]) P.box(BR, e * 0.8, 0.98, 0.035, 0.05, 1.06, 0.035);
    P.box(BR, 0, 0.98, 0.036, 1.6, 0.05, 0.037)
      .box(BR, 0, 1.99, 0.036, 1.6, 0.05, 0.037)
      .box('#a87a48', 0, 2.1, 0.03, 1.36, 0.32, 0.028)
      .surface();
    A1.put([(i % 3) * 341, 400 + Math.floor(i / 3) * 80, 341, 80], f, 1.33, 0.3, 0, 2.11, 0.046);
    const pin = (rx, ry2, x, yy, ww, hh, rz) => {
        const c = cos(rz),
          q = sin(rz);
        A1.grid([rx, ry2, 150, 146], 4, 3, (a, b) => {
          const X = (a - 0.5) * ww,
            Y = (b - 0.5) * hh;
          return f(x + X * c - Y * q, yy + X * q + Y * c, 0.041 + 0.012 * Math.max(0, 0.45 - b) * (1 + sin(a * 5 + i)));
        });
      },
      sh = [
        [0, 1],
        [2, 4],
        [1, 3],
        [5, 0],
        [4, 2],
        [3, 5],
      ][i];
    sh.forEach((k, q) =>
      pin(
        704 + (k % 2) * 160,
        563 + Math.floor(k / 2) * 154,
        (q ? 0.5 : -0.52) + 0.05 * sin(i * 3 + q),
        1.62 + 0.05 * sin(i * 7 + q * 2),
        0.27,
        0.27,
        0.05 * sin(i * 5 + q * 3),
      ),
    );
    // the patrol's sign, painted on a wood disc
    P.surface('plywood')
      .cyl('#d8b67e', 0, 1.69 - 0.011, 0.047, 0.205, 0.022, 0.205, low ? 20 : 48, 0, PI / 2)
      .surface();
    A1.grid([(i % 3) * 341 + 40, Math.floor(i / 3) * 200 + 34, 146, 132], low ? 16 : 36, 1, (a, b) => {
      const t = a * 2 * PI,
        r = 0.188 * Math.max(b, 0.01);
      return f(sin(t) * r, 1.69 + cos(t) * r, 0.0592);
    });
    for (let q = A1.T.length - (low ? 17 : 37) * 4, n = 0; q < A1.T.length; q += 2, n++) {
      const a = Math.floor(n / 2) / (low ? 16 : 36),
        b = n % 2,
        t = a * 2 * PI;
      A1.T[q] = ((i % 3) * 341 + 112 + sin(t) * 66 * b) / 1024;
      A1.T[q + 1] = 1 - (Math.floor(i / 3) * 200 + 100 - cos(t) * 66 * b) / 1024;
    }
    // hooks with what hangs there
    P.surface('timber').box(BR, 0, 1.12, 0.05, 1.46, 0.07, 0.02).surface();
    for (let k = 0; k < 6; k++) {
      const x = -0.65 + k * 0.26;
      P.surface('metal')
        .tube(
          '#c2a35a',
          [
            [x, 1.165, 0.058],
            [x, 1.155, 0.1],
            [x, 1.175, 0.118],
          ],
          0.005,
          { seg: 6 },
        )
        .surface();
      const j = (k * 5 + i * 3) % 6;
      if (j === 0) {
        const mx = at4(u + x, 1.155, VN + 0.092);
        rp.line(
          mx,
          Array.from({ length: low ? 12 : 26 }, (_, q) => {
            const a = q * 0.72;
            return [0.055 * sin(a) * (1 + 0.06 * sin(q)), -0.12 + 0.12 * cos(a), 0.008 + (q % 5) * 0.006];
          }),
          0.0042,
          i % 2 ? WHITE : MANILA,
          { per: low ? 1 : 2, s: low ? 4 : 5 },
        );
      } else if (j === 1) P.surface('fabric').towel(col, x, 1.162, 0.094, 0.1, 0.24, 0.2, { r: 0.008, amp: 0.012 }).surface();
      else if (j === 2) {
        P.surface('fabric')
          .sheet('#24513b', at4(x, 1.05, 0.066), low ? 12 : 34, low ? 4 : 10, (a, q, o) => {
            const t = a * 2 * PI,
              u2 = Math.max(0, cos(t)),
              R = sin((q * PI) / 2),
              D = cos((q * PI) / 2);
            o.set(
              R * sin(t) * 0.118 * (1 - 0.34 * u2 * u2) + 0.012 * R * (1 - u2),
              R * cos(t) * (cos(t) > 0 ? 0.112 : 0.128),
              0.004 + 0.05 * D ** 0.6 * (1 - 0.3 * cos(t) * R) + R * D * 0.02 * sin(t * 5 + 1 + q * 2),
            );
          })
          .tube(
            '#15211b',
            [
              [x - 0.062, 1.146, 0.085],
              [x - 0.03, 1.163, 0.092],
              [x + 0.03, 1.163, 0.092],
              [x + 0.062, 1.146, 0.085],
            ],
            0.008,
          )
          .surface();
        P.box('#caa24a', x - 0.04, 1.1, 0.112, 0.02, 0.024, 0.006);
      } else if (j === 3)
        P.surface('metal')
          .lathe(
            ['#e8e6da', '#3f7aa0', '#c0523c'][i % 3],
            [
              [0, 0],
              [0.038, 0],
              [0.041, 0.006],
              [0.041, 0.078],
              [0.043, 0.08],
              [0.038, 0.078],
              [0.037, 0.006],
              [0, 0.006],
            ],
            x + 0.005,
            1.055,
            0.112,
            { rz: 0.35, seg: low ? 10 : 26 },
          )
          .surface();
    }
    // bench, patrol box below it
    P.surface('timber').box('#b98c55', 0, 0.42, 0.33, 1.62, 0.035, 0.145).box('#b08450', 0, 0.42, 0.49, 1.62, 0.035, 0.145).surface();
    for (const e of [-0.66, 0.66]) P.surface('timber').box('#8d6238', e, 0.045, 0.41, 0.05, 0.375, 0.28).surface();
    P.box('#8d6238', 0, 0.36, 0.41, 1.27, 0.05, 0.04);
    const bx = i % 2 ? -0.24 : 0.22;
    P.surface('plywood').box(col, bx, 0.065, 0.42, 0.76, 0.24, 0.34).box(dk, bx, 0.3, 0.42, 0.78, 0.04, 0.36).surface();
    for (const e of [-1, 1]) {
      P.box('#6b4a28', bx + e * 0.3, 0.045, 0.42, 0.05, 0.02, 0.32);
      P.surface('metal')
        .box('#8b8f8c', bx + e * 0.26, 0.235, 0.594, 0.045, 0.085, 0.008)
        .surface();
      rp.line(
        at4(u + bx + e * 0.382, 0.2, VN + 0.42, PI / 2),
        [
          [-0.075, 0.03, 0],
          [-0.06, -0.02, e * 0.018],
          [0, -0.04, e * 0.03],
          [0.06, -0.02, e * 0.018],
          [0.075, 0.03, 0],
        ],
        0.007,
        MANILA,
        { per: low ? 1 : 3, s: low ? 4 : 5 },
      );
    }
    A1.put([(i % 3) * 341 + 14, 404 + Math.floor(i / 3) * 80, 205, 72], f, 0.34, 0.11, bx, 0.12, 0.5915);
    // on the bench and beside the box
    const on = [
      [-0.55, 0.05],
      [0.52, -0.1],
      [-0.05, 0.1],
    ];
    [
      [(i * 2) % 6, 0],
      [(i * 2 + 3) % 6, 1],
    ]
      .slice(0, 1 + (i % 2))
      .forEach(([c, q]) => P.copy(PACK[c], on[q][0], 0.455, 0.36, on[q][1]));
    if (i % 2 === 0) P.copy(mess, 0.35, 0.455, 0.4, 0.3).copy(mess, 0.36, 0.535, 0.4, 0.22);
    else P.copy(BILLY[i % 3], 0.05, 0.455, 0.42, 0.6);
    if (i % 3 === 1)
      P.surface('fabric')
        .rbox('#51653f', -0.15, 0.455, 0.42, 0.34, 0.05, 0.24, 0.02, 0.06)
        .rbox('#5a6e46', -0.15, 0.503, 0.42, 0.33, 0.045, 0.23, 0.02, 0.02)
        .surface();
    P.copy(boot.pair, bx > 0 ? -0.42 : 0.44, 0.045, 0.45, i % 2 ? 0.15 : -0.1);
    if (i % 3 !== 2) P.copy(boot.pair, bx > 0 ? -0.16 - 0.52 : 0.68, 0.045, 0.36, 0.2);
    s.copy(P, u, 0, VN, 0);
    K.box(u - 0.81, u + 0.81, VN + 0.25, VN + 0.57, 0, 0.455);
    K.rect(u - 0.81, u + 0.81, VN + 0.25, VN + 0.57, 0.455);
    ao(u, VN + 0.42, 1.6, 0.34, 0.5, 0.12);
    ao(u + bx, VN + 0.43, 0.78, 0.36, 0.45, 0.05);
    K.seat(u + 0.1, y, VN + 0.44, 0, { height: 0.41, name: name + ' bench', when: () => globalThis.__leme?.act?.id !== 'dhs-knot' });
    // flag on a staff at the corner post
    const fu = u + BW / 2 - 0.09,
      fz = VN + 1.07;
    s.surface('timber')
      .bar('#9a6a3a', [fu, y, fz], [fu, 2.86, fz], 0.0135, low ? 6 : 14)
      .surface('metal')
      .lathe(
        '#c9a24a',
        [
          [0, 0],
          [0.018, 0],
          [0.02, 0.02],
          [0.012, 0.035],
          [0.02, 0.055],
          [0, 0.1],
        ],
        fu,
        2.85,
        fz,
        { seg: low ? 8 : 20 },
      )
      .surface();
    for (const yy of [0.9, 1.9])
      if (!low)
        rp.line(
          at4(fu, yy, fz, Math.atan2(0.03, -0.09)),
          Array.from({ length: 29 }, (_, q) => {
            const n = q % 8,
              e = n < 5,
              A = ((e ? [-100, -50, 0, 50, 100] : [0, 0, 0, 0, 0, 104, 180, 256])[n] * PI) / 180,
              R = e ? 0.0345 : 0.0162;
            return [R * sin(A), q * 0.0009, (e ? 0.095 : 0) + R * cos(A)];
          }),
          0.0026,
          WHITE,
          { per: 2, s: 3 },
        );
    const fl = [(i % 3) * 341, Math.floor(i / 3) * 200, 341, 200],
      sw = 0.55 + 0.25 * sin(i * 2.4);
    A1.grid(
      fl,
      low ? 8 : 26,
      low ? 3 : 10,
      (a, b) => {
        const L = 0.56,
          h = 0.34 * (1 - a * 0.82),
          droop = a * a * 0.17 * (1 + 0.3 * sin(i)),
          wv = sin(a * 8 + b * 1.2 + i * 1.7) * 0.035 * a;
        const X = -0.016 - a * L * (1 - 0.1 * sw),
          Yc = 2.6 - droop - a * 0.06;
        return [fu + X, Yc + (b - 0.5) * h, fz + wv + 0.03 * a * sw];
      },
      true,
    );
  });

  // ================= west wall: knot board, ropes on pegs
  const KB = -17.44,
    kf = at(UI + 0.012, KB, PI / 2),
    kc = (i) => [((i % 3) - 1) * 0.71, i < 3 ? 2.02 : 1.3],
    KR = 0.015;
  {
    const P = new Den();
    P.surface('plywood').box('#a9814e', 0, 0.86, 0.012, 2.2, 1.6, 0.022).surface('timber');
    for (const e of [-1, 1])
      P.box('#6f4a28', e * 1.1, 0.84, 0.022, 0.06, 1.64, 0.045).box('#6f4a28', 0, e < 0 ? 0.84 : 2.43, 0.022, 2.2, 0.06, 0.046);
    P.surface();
    for (const x of [-0.355, 0.355]) P.box('#8d6238', x, 0.9, 0.025, 0.012, 1.53, 0.006);
    P.box('#8d6238', 0, 1.655, 0.025, 2.14, 0.012, 0.006);
    // real poles for the hitch and the lashing
    const [cx, cy] = kc(1),
      Rp = 0.036;
    P.surface('timber')
      .cyl('#9a6d3f', cx, cy - 0.27, 0.095, Rp, 0.54, Rp, low ? 12 : 32, 0, 0, PI / 2)
      .surface();
    for (const e of [-0.22, 0.22]) P.box('#6f4a28', cx + e, cy - 0.05, 0.05, 0.05, 0.1, 0.055);
    rp.line(at4(...kf(cx, cy, 0.095), PI / 2, 0, 0, KR), clove(Rp / KR), 1 * KR, WHITE, { tip: RED, per: low ? 2 : 4, s: low ? 5 : 8 });
    const [lx, ly] = kc(4),
      a = 0.03;
    P.surface('timber')
      .cyl('#9a6d3f', lx, ly - 0.24, 0.066, a, 0.53, a, low ? 12 : 32)
      .cyl('#ab7c49', lx, ly - 0.26, 0.066 + 2 * a, a, 0.52, a, low ? 12 : 32, 0, 0, PI / 2)
      .surface();
    for (const e of [-0.235, 0.235]) P.box('#6f4a28', lx, ly + e + 0.01, 0.034, 0.08, 0.04, 0.03);
    rp.line(at4(...kf(lx, ly, 0.066), PI / 2), startLash(a, 0.0058, 3, 2), 0.0058, MANILA, { per: low ? 1 : 3, s: low ? 4 : 7 });
    for (const [i, L] of [
      [
        0,
        [
          [REEF_A, WHITE],
          [flipX(REEF_A), BLUE],
        ],
      ],
      [2, [[BOW, WHITE]]],
      [
        3,
        [
          [BEND_A, ORANGE],
          [BEND_B, WHITE],
        ],
      ],
    ])
      for (const [p, c] of L)
        rp.line(
          at4(...kf(kc(i)[0], kc(i)[1] + (i === 2 ? 0.025 : 0), i ? 0.075 : 0.056), PI / 2, 0, 0, KR * (i === 2 ? 0.98 : 1)),
          p,
          KR,
          c,
          { tip: c === WHITE ? RED : WHITE, per: low ? 2 : 5, s: low ? 5 : 9 },
        );
    for (let i = 0; i < 6; i++) {
      const [x, yy] = kc(i);
      A2.put([512 + (i % 3) * 170, 880 + Math.floor(i / 3) * 44, 170, 44], kf, 0.3, 0.074, x, yy - 0.345, 0.0345);
      P.box('#e6dcc0', x, yy - 0.35, 0.028, 0.31, 0.084, 0.01);
      for (const e of [-1, 1])
        P.surface('metal')
          .cyl('#c9b26a', x + e * 0.3, yy + 0.3 - 0.003, 0.028, 0.006, 0.006, 0.006, 8, 0, PI / 2)
          .surface();
    }
    w.copy(P, UI + 0.012, 0, KB, PI / 2);
  }
  const hank = (f0, ry, x, yy, z, r, col, turns, k = 1) => {
    const mx = at4(...f0(x, yy, z), ry),
      p = [];
    const st = low ? 6 : 10;
    for (let i = 0; i <= turns * st; i++) {
      const a = (i / st) * 2 * PI,
        t = Math.floor(i / st + 0.25),
        lay = [0, 0.9, -0.9, 0.4, -0.5, 1.6, -1.5, 0.1, 1.2, -1.1][t % 10] * r,
        dz = (t % 4) * r * 1.65;
      p.push([
        (0.115 * k + lay) * sin(a) * (1 - 0.35 * cos(a)),
        -0.27 * k + (0.27 * k + lay * 0.6) * cos(a) + (cos(a) < -0.6 ? -0.02 * (t % 3) : 0),
        dz + r,
      ]);
    }
    rp.line(mx, p, r, col, { per: low ? 1 : 2, s: low ? 4 : 5 });
    const q = [],
      hh = -0.2 * k,
      W0 = 0.052 * k + r * 1.5,
      Z0 = r * 3.4;
    void W0;
    const e = low ? 6 : 8;
    for (let i = 0; i <= 6 * e; i++) {
      const a = (i / e) * 2 * PI;
      q.push([(0.106 * k + r * 2.2) * cos(a), hh + (i / (6 * e)) * r * 12, Z0 + r * 4.6 * sin(a)]);
    }
    rp.line(mx, q, r, col, { per: low ? 1 : 2, s: low ? 4 : 7 });
  };
  {
    const V = -15.1,
      f = at(UI + 0.012, V, PI / 2),
      P = new Den(),
      C = [MANILA, WHITE, MANILA, BLUE, MANILA, ORANGE, MANILA, WHITE, MANILA, MANILA];
    for (const [r, yy] of [
      [0, 2.3],
      [1, 1.5],
    ]) {
      P.surface('timber')
        .box('#8d6238', 0, yy - 0.06, 0.012, 2.05, 0.12, 0.024)
        .surface();
      for (let k = 0; k < 5; k++) {
        const x = -0.8 + k * 0.4;
        P.surface('timber')
          .cyl('#c39a63', x, yy - 0.085, 0.1, 0.014, 0.17, 0.0125, low ? 8 : 18, 0, PI / 2 - 0.12)
          .surface();
        if (r * 5 + k === 8) continue;
        hank(
          f,
          PI / 2,
          x,
          yy + 0.002,
          0.045,
          [0.0085, 0.007, 0.0095, 0.006, 0.0085][k],
          C[r * 5 + k],
          low ? 5 : 8 + ((k * 3 + r) % 3),
          0.94 + 0.1 * sin(k * 3 + r),
        );
      }
    }
    w.copy(P, UI + 0.012, 0, V, PI / 2);
  }
  // switches and fan dial by the door; first aid and the red bottle in the corner
  s.rbox('#eceae0', UI + 0.012, 1.28, -13.98, 0.02, 0.09, 0.15, 0.006).rbox('#eceae0', UI + 0.012, 1.42, -13.98, 0.03, 0.09, 0.09, 0.008);
  {
    const v = -9.98,
      X = UI + 0.075;
    s.rbox('#e9ebe6', X, 1.35, v, 0.13, 0.36, 0.42, 0.012)
      .box('#2f8f55', X + 0.0665, 1.49, v, 0.004, 0.05, 0.16, 0, 0, 0, 0)
      .box('#2f8f55', X + 0.0665, 1.435, v, 0.004, 0.16, 0.05, 0, 0, 0, 0)
      .box('#c3c7c2', X + 0.066, 1.36, v + 0.17, 0.008, 0.05, 0.02);
    s.lathe(
      '#b3241d',
      [
        [0, 0],
        [0.068, 0],
        [0.076, 0.012],
        [0.076, 0.4],
        [0.06, 0.445],
        [0.025, 0.47],
        [0.022, 0.5],
        [0, 0.5],
      ],
      UI + 0.1,
      0.42,
      v + 0.05,
      { seg: low ? 12 : 32 },
    )
      .box('#f1ecdc', UI + 0.1765, 0.58, v + 0.05, 0.003, 0.14, 0.07, 0, 0, 0, 0)
      .box('#23231f', UI + 0.1, 0.915, v + 0.05, 0.05, 0.03, 0.12)
      .tube(
        '#23231f',
        [
          [UI + 0.12, 0.92, v + 0.03],
          [UI + 0.19, 0.86, v - 0.02],
          [UI + 0.19, 0.65, v - 0.03],
          [UI + 0.17, 0.55, v - 0.02],
        ],
        0.011,
      );
    m.box('#9aa09c', UI + 0.02, 0.6, v + 0.05, 0.03, 0.05, 0.16);
    K.box(U0, UI + 0.19, v - 0.08, v + 0.15, 0, 1);
  }

  // ================= south wall: whiteboard, roster, spars, maps
  {
    const u = 31.4,
      f = at(u, VS - 0.004, PI),
      P = new Den();
    P.surface('metal').box('#a9b0af', 0, 0.98, 0.012, 2.16, 1.18, 0.022).box('#8f9695', 0, 0.95, 0.06, 1.6, 0.018, 0.1).surface();
    P.rbox('#27313a', 0.55, 0.968, 0.06, 0.13, 0.035, 0.05, 0.008);
    for (let k = 0; k < 3; k++)
      P.cyl(
        ['#22282b', '#b0392c', '#2a5a9a'][k],
        -0.4 + k * 0.16,
        0.978 - 0.065,
        0.06 + k * 0.01,
        0.009,
        0.13,
        0.009,
        8,
        0.1 * k,
        0,
        PI / 2,
      );
    s.copy(P, u, 0, VS - 0.004, PI);
    const wb = new T.Mesh(new T.PlaneGeometry(2.08, 1.1), new T.MeshStandardMaterial({ color: '#f6f8f5', roughness: 0.28 })),
      q = f(0, 1.57, 0.0262);
    K.set(wb, q[0], q[1], q[2], PI, g);
    const draw = (c, W, H) => {
      const k = W / 2.08,
        X = (a) => (a + 1.04) * k,
        Y = (b) => H - (b + 0.55) * k,
        ln = (col, wd, ...p) => {
          c.strokeStyle = col;
          c.lineWidth = wd * k;
          c.lineCap = c.lineJoin = 'round';
          c.beginPath();
          p.forEach(([a, b], i) => (i ? c.lineTo(X(a), Y(b)) : c.moveTo(X(a), Y(b))));
          c.stroke();
        },
        t = (s0, a, b, z, col = '#22282b', al = 'left') => {
          c.font = `700 ${z * k}px "Comic Neue", "Segoe Print", "Bradley Hand", ${F}`;
          c.fillStyle = col;
          c.textAlign = al;
          c.textBaseline = 'middle';
          c.fillText(s0, X(a), Y(b));
        },
        B = '#22282b',
        L = '#2a5a9a',
        Rr = '#b0392c';
      t('GATEWAY  v7', -0.98, 0.46, 0.085, Rr);
      for (const e of [-1, 1]) {
        ln(B, 0.012, [-0.32 + e * 0.27, -0.42], [-0.32 + e * 0.19, 0.27]);
        ln(B, 0.012, [-0.32 + e * 0.43, -0.42], [-0.32 + e * 0.21, 0.27]);
        ln(B, 0.009, [-0.32 + e * 0.27, -0.2], [-0.32 + e * 0.36, -0.2]);
        ln(L, 0.007, [-0.32 + e * 0.26, -0.36], [-0.32 + e * 0.35, -0.03]);
        ln(L, 0.007, [-0.32 + e * 0.39, -0.36], [-0.32 + e * 0.24, -0.03]);
        ln('#6f7a7c', 0.004, [-0.32 + e * 0.2, 0.26], [-0.32 + e * 0.6, -0.42]);
      }
      ln(B, 0.012, [-0.6, 0.24], [-0.04, 0.24]);
      ln(B, 0.012, [-0.58, 0.09], [-0.06, 0.09]);
      for (let i = 0; i < 5; i++) ln(L, 0.007, [-0.54 + i * 0.088, 0.09], [-0.5 + i * 0.088, 0.24]);
      ln('#6f7a7c', 0.005, [-1, -0.42], [0.34, -0.42]);
      for (const e of [-1, 1]) {
        ln(B, 0.008, [-0.32 + e * 0.19, 0.27], [-0.32 + e * 0.19, 0.4]);
        c.fillStyle = Rr;
        c.beginPath();
        c.moveTo(X(-0.32 + e * 0.19), Y(0.4));
        c.lineTo(X(-0.21 + e * 0.19), Y(0.365));
        c.lineTo(X(-0.32 + e * 0.19), Y(0.33));
        c.fill();
      }
      ln(Rr, 0.005, [-0.62, -0.49], [-0.02, -0.49]);
      t('1.7 m', -0.32, -0.515, 0.05, Rr, 'center');
      ln(Rr, 0.005, [-0.93, -0.42], [-0.93, 0.27]);
      t('4.3', -0.91, 0.02, 0.055, Rr);
      t('Spars: 4 long', 0.42, 0.32, 0.06, B);
      t('6 short', 0.63, 0.23, 0.06, B);
      t('10 braces', 0.63, 0.14, 0.06, B);
      t('Square lash: 22', 0.42, 0.01, 0.06, L);
      t('Rope: more', 0.42, -0.09, 0.06, L);
      t('v6 looked L.', 0.42, -0.25, 0.065, Rr);
      t('No shortcuts.', 0.42, -0.36, 0.065, Rr);
    };
    ctx.surface({
      mesh: wb,
      w: 2.08,
      h: 1.1,
      tools: ['pen', 'eraser'],
      colors: ['#22282b', '#b0392c', '#2a5a9a'],
      save: 'dhs-den-board',
      name: 'Whiteboard',
      draw,
    });
    A1.put([0, 560, 380, 464], at(33.02, VS - 0.004, PI), 0.7, 0.855, 0, 1.22, 0.026);
    s.surface('timber')
      .box('#8d6238', 33.02, 1.19, VS - 0.014, 0.76, 0.915, 0.02)
      .surface();
  }
  {
    const SU = 36.03,
      z = VS,
      P = new Den(),
      arm = [0.32, 0.66, 1.0, 1.34];
    for (const x of [-1.45, 0, 1.45]) {
      P.surface('metal').box('#50625a', x, 0.045, 0.05, 0.06, 1.72, 0.05).box('#50625a', x, 0.045, 0.33, 0.06, 0.05, 0.62);
      for (const yy of arm) P.box('#50625a', x, yy, 0.3, 0.05, 0.04, 0.5).box('#50625a', x, yy + 0.03, 0.535, 0.05, 0.07, 0.03);
      P.surface();
    }
    const log = (x, yy, zz, L, r, tag, i) => {
        const bam = tag === 0,
          c = bam ? '#b3a158' : ['#9b7045', '#a67c4e', '#8c6440'][i % 3];
        P.surface(bam ? 'plastic' : 'timber').cyl(c, x, yy + r - L / 2, zz, r, L, r * 0.9, low ? 8 : 22, 0, 0, PI / 2);
        if (bam)
          for (let k = 1; k < 9; k++)
            P.bar(
              '#8f7f42',
              [x - L / 2 + (k * L) / 9 + 0.03 * sin(k * 7 + i) - 0.006, yy + r, zz],
              [x - L / 2 + (k * L) / 9 + 0.03 * sin(k * 7 + i) + 0.006, yy + r, zz],
              r * 1.06,
              14,
            );
        else
          for (const e of [-1, 1])
            P.surface('plastic').cyl(
              tag,
              x + e * (L / 2 - 0.09),
              yy + r - 0.06,
              zz,
              r * (e < 0 ? 0.93 : 1.02),
              0.12,
              r * (e < 0 ? 0.92 : 1.01),
              low ? 8 : 22,
              0,
              0,
              PI / 2,
            );
        P.surface();
      },
      TAG = ['#ecebe2', '#3f7d4a', '#b0392c', '#22386b', '#1b1c1d'];
    let n = 0;
    arm.forEach((yy, k) => {
      let zz = 0.1;
      const rr = [0.05, 0.042, 0.036, 0.03][k];
      for (let j = 0; zz + rr * 2 < 0.52 && j < 9; j++) {
        const r = rr * (1 + 0.1 * sin(n * 3.1));
        zz += r;
        if (k === 3) {
          if (j < 3) log((j % 2 ? -1 : 1) * 0.55, yy + 0.04, zz, 1.9, r, TAG[1], n++);
          else for (const e of [-1, 1]) log(e * 0.737, yy + 0.04, zz, 1.46, r, TAG[0], n++);
        } else
          log(
            0.03 * sin(n * 5),
            yy + 0.04,
            zz,
            k === 0 ? (j > 1 ? 3.35 : 3.75) : k === 1 ? 3.5 + 0.1 * sin(n * 2.3) : 3.05,
            r,
            k === 1 ? 0 : k === 0 ? TAG[j > 1 ? 3 : 4] : TAG[2],
            n++,
          );
        zz += r + 0.004;
      }
    });
    s.copy(P, SU, 0, z, PI);
    K.box(SU - 1.98, SU + 1.98, VS - 0.6, V1, 0, 1.78);
    ao(SU, VS - 0.3, 3.1, 0.6, 0.6, 0.18);
    A2.put([0, 540, 512, 484], at(34.9, VS - 0.004, PI), 1.1, 1.04, 0, 1.98, 0.012);
    A2.put([512, 540, 512, 340], at(36.75, VS - 0.004, PI), 1.35, 0.9, 0, 2.05, 0.012);
    for (const [u, ww, y0, h] of [
      [34.9, 1.1, 1.98, 1.04],
      [36.75, 1.35, 2.05, 0.9],
    ])
      for (const yy of [y0 - 0.012, y0 + h - 0.012])
        s.surface('timber')
          .box('#6f4a28', u, yy, VS - 0.014, ww + 0.04, 0.025, 0.02)
          .surface();
  }

  // ================= east side: shelves with tents and pots, trunks
  const rack = (P, L, Dp, H, lv) => {
      P.surface('metal');
      for (const e of [-1, 1])
        for (const z of [0.02, Dp - 0.02]) {
          P.box('#76848a', e * (L / 2 - 0.018), 0.045, z, 0.036, H, 0.036);
          P.box('#33393a', e * (L / 2 - 0.018), 0.045, z, 0.046, 0.02, 0.046);
        }
      for (const yy of lv) {
        P.box('#8c999d', 0, yy - 0.035, 0.012, L - 0.03, 0.045, 0.018).box('#8c999d', 0, yy - 0.035, Dp - 0.012, L - 0.03, 0.045, 0.018);
        P.surface('plywood')
          .box('#c8a26c', 0, yy - 0.008, Dp / 2, L - 0.05, 0.014, Dp - 0.03)
          .surface('metal');
      }
      P.surface();
    },
    LV = [0.16, 0.62, 1.08, 1.5, 1.88];
  const tent = (P, x, yy, z, c, L = 0.62, r = 0.11, ry = PI / 2) => {
      P.surface('fabric').sheet(
        c,
        Build.at(x, yy + r, z, ry - PI / 2).clone(),
        low ? 9 : 22,
        low ? 6 : 14,
        (a, b, o) => {
          const t = a * 2 * PI,
            k =
              Math.min(1, Math.sin(Math.min(b, 1 - b) * PI * 3.2 > PI / 2 ? PI / 2 : Math.min(b, 1 - b) * PI * 3.2) + 0.08) *
              r *
              (1 + 0.03 * sin(b * 40 + t * 3));
          o.set(cos(t) * k, Math.max(-r * 0.94, sin(t) * k), (b - 0.5) * L);
        },
        { loop: true, ends: true },
      );
      for (const e of [-0.2, 0.2])
        P.cyl(
          '#2a2c29',
          x + (ry === 0 ? 0 : 0) + sin(ry - PI / 2) * e * L,
          yy + r - 0.0125,
          z + cos(ry - PI / 2) * e * L,
          r * 1.035,
          0.025,
          r * 1.035,
          low ? 10 : 26,
          ry - PI / 2,
          PI / 2,
        );
      P.surface();
    },
    roll = (P, x, yy, z, c, L = 0.46, r = 0.075) => {
      P.surface('fabric')
        .cyl(c, x, yy + r - L / 2, z, r, L, r, low ? 10 : 26, PI / 2, 0, PI / 2)
        .surface();
      if (!low)
        for (const k of [0.8, 0.55, 0.3])
          P.raw(new T.TorusGeometry(r * k, 0.004, 3, 22), '#2b3134', Build.at(x, yy + r, z + L / 2 + 0.001));
    };
  const lantern = (P, G, x, yy, z, c) => {
    P.surface('metal')
      .lathe(
        c,
        [
          [0, 0],
          [0.07, 0],
          [0.075, 0.008],
          [0.075, 0.03],
          [0.055, 0.045],
          [0.032, 0.052],
          [0.03, 0.075],
          [0.044, 0.08],
          [0.044, 0.086],
          [0, 0.086],
        ],
        x,
        yy,
        z,
        { seg: low ? 12 : 30 },
      )
      .lathe(
        c,
        [
          [0.044, 0.192],
          [0.046, 0.2],
          [0.03, 0.212],
          [0.03, 0.235],
          [0.042, 0.24],
          [0.02, 0.258],
          [0, 0.26],
        ],
        x,
        yy,
        z,
        { seg: low ? 12 : 30 },
      );
    for (const e of [-1, 1])
      P.tube(
        c,
        [
          [x + e * 0.05, yy + 0.03, z],
          [x + e * 0.08, yy + 0.06, z],
          [x + e * 0.08, yy + 0.18, z],
          [x + e * 0.055, yy + 0.225, z],
          [x + e * 0.025, yy + 0.225, z],
        ],
        0.006,
        { seg: 6 },
      );
    P.tube(
      '#8d9290',
      [
        [x - 0.08, yy + 0.19, z],
        [x - 0.075, yy + 0.29, z],
        [x, yy + 0.335, z],
        [x + 0.075, yy + 0.29, z],
        [x + 0.08, yy + 0.19, z],
      ],
      0.0022,
      { seg: 5 },
    ).surface();
    P.cyl('#e6dcc0', x, yy + 0.086, z, 0.008, 0.02, 0.006, 8);
    G.lathe(
      '#eef4f0',
      [
        [0.034, 0.086],
        [0.05, 0.115],
        [0.052, 0.14],
        [0.042, 0.17],
        [0.034, 0.193],
      ],
      x,
      yy,
      z,
      { seg: low ? 12 : 30 },
    );
  };
  const stove = (P, x, yy, z, c) => {
      P.surface('metal').lathe(
        c,
        [
          [0, 0],
          [0.052, 0],
          [0.055, 0.008],
          [0.055, 0.07],
          [0.035, 0.09],
          [0.012, 0.095],
          [0.012, 0.115],
          [0.03, 0.12],
          [0.034, 0.135],
          [0, 0.137],
        ],
        x,
        yy,
        z,
        { seg: low ? 12 : 28 },
      );
      for (let k = 0; k < 3; k++) {
        const a = k * 2.094;
        P.bar(
          '#a4a9a6',
          [x + 0.02 * cos(a), yy + 0.12, z + 0.02 * sin(a)],
          [x + 0.085 * cos(a), yy + 0.155, z + 0.085 * sin(a)],
          0.004,
          6,
        ).bar(
          '#a4a9a6',
          [x + 0.085 * cos(a), yy + 0.155, z + 0.085 * sin(a)],
          [x + 0.03 * cos(a), yy + 0.155, z + 0.03 * sin(a)],
          0.004,
          6,
        );
      }
      P.tube(
        '#a4a9a6',
        [
          [x + 0.012, yy + 0.105, z],
          [x + 0.06, yy + 0.105, z + 0.02],
          [x + 0.075, yy + 0.09, z + 0.025],
        ],
        0.003,
      ).surface();
    },
    jerry = (P, x, yy, z, c, ry = 0) => {
      const q = new Den()
        .surface('plastic')
        .rbox(c, 0, 0, 0, 0.17, 0.33, 0.3, 0.035)
        .rbox(c, 0, 0.345, -0.01, 0.045, 0.032, 0.2, 0.014)
        .cyl(c, 0, 0.31, -0.09, 0.02, 0.05, 0.016, 10)
        .cyl(c, 0, 0.31, 0.07, 0.02, 0.05, 0.016, 10)
        .cyl('#e9e6da', 0, 0.325, 0.12, 0.03, 0.035, 0.028, low ? 10 : 24)
        .surface();
      P.copy(q, x, yy, z, ry);
    },
    crate = (P, x, yy, z, c, ww = 0.4, h = 0.24, d = 0.34) => {
      P.surface('plastic')
        .box(c, x, yy, z, ww - 0.03, 0.015, d - 0.03)
        .surface('plastic');
      for (const e of [-1, 1])
        P.box(c, x + e * (ww / 2 - 0.008), yy, z, 0.016, h, d)
          .box(c, x, yy, z + e * (d / 2 - 0.008), ww, h, 0.016)
          .box(c, x, yy + h - 0.025, z + e * (d / 2 + 0.002), ww + 0.02, 0.025, 0.02)
          .box(c, x + e * (ww / 2 + 0.002), yy + h - 0.025, z, 0.02, 0.025, d + 0.02);
      P.surface();
    };
  {
    const P = new Den(),
      G = new Den(),
      Dp = 0.5;
    rack(P, 1.8, Dp, 1.88, LV);
    for (const [k, c] of ['#56683c', '#b5672d', '#56683c', '#3e5d7a', '#56683c', '#b5672d'].entries())
      tent(P, -0.68 + k * 0.27 + (k > 4 ? 0 : 0), LV[0], 0.26, c, 0.48, 0.118, PI / 2);
    for (let k = 0; k < 8; k++) roll(P, -0.76 + k * 0.165, LV[1], 0.26, k % 3 === 1 ? '#8c979b' : '#2f6394');
    for (let k = 0; k < 7; k++) roll(P, -0.68 + k * 0.165, LV[1] + 0.135, 0.255, k % 2 ? '#2f6394' : '#4a5d3a');
    roll(P, 0.66, LV[1], 0.26, '#4a5d3a', 0.44, 0.1);
    for (let k = 0; k < 5; k++)
      for (let q = 0; q < 2 + (k % 3 === 0); q++)
        P.copy(mess, -0.72 + k * 0.23, LV[2] + 0.001 + q * 0.084, 0.27, PI / 2 + 0.06 * sin(k * 4 + q));
    P.copy(BILLY[2], 0.44, LV[2], 0.25, 0.4).copy(BILLY[1], 0.72, LV[2], 0.27, 1);
    for (const [k, c] of ['#2f5d8a', '#2f5d8a', '#a3372c', '#2f5d8a'].entries()) stove(P, -0.74 + k * 0.21, LV[3], 0.27, c);
    for (const [k, c] of ['#a3372c', '#3f5f4a', '#a3372c', '#8a8f8c'].entries()) lantern(P, G, 0.14 + k * 0.21, LV[3], 0.27, c);
    P.surface('fabric')
      .rbox('#c9bd9a', -0.45, LV[4], 0.25, 0.75, 0.13, 0.42, 0.05, 0.04)
      .rbox('#bfb28c', -0.45, LV[4] + 0.12, 0.25, 0.7, 0.1, 0.4, 0.045, -0.03)
      .surface();
    s.copy(P, UE - 0.012, 0, -18.78, -PI / 2);
    gl.copy(G, UE - 0.012, 0, -18.78, -PI / 2);
  }
  {
    const P = new Den(),
      Dp = 0.5;
    rack(P, 1.8, Dp, 1.88, LV);
    jerry(P, -0.76, LV[0], 0.26, '#3f78a8');
    jerry(P, -0.56, LV[0], 0.26, '#3f78a8');
    jerry(P, -0.36, LV[0], 0.27, '#dfe3dd', 0.06);
    crate(P, 0.0, LV[0], 0.25, '#4b6f56');
    crate(P, 0.45, LV[0], 0.25, '#a3522e');
    for (let k = 0; k < (low ? 5 : 12); k++)
      P.surface('timber')
        .bar(
          '#c39a63',
          [-0.13 + (k % 6) * 0.05, LV[0] + 0.02 + (k > 5) * 0.03, 0.16],
          [-0.15 + (k % 6) * 0.056, LV[0] + 0.3 + 0.02 * sin(k * 3), 0.29 + 0.03 * sin(k)],
          0.011,
          6,
          0.013,
        )
        .surface();
    for (let k = 0; k < (low ? 3 : 7); k++)
      P.surface('fabric')
        .rbox(
          ['#c9bd9a', '#51653f', '#8c979b'][k % 3],
          0.34 + (k % 3) * 0.11,
          LV[0] + 0.02 + Math.floor(k / 3) * 0.07,
          0.25,
          0.1,
          0.07,
          0.26,
          0.02,
        )
        .surface();
    crate(P, -0.62, LV[1], 0.25, '#c9b037', 0.42, 0.26);
    crate(P, -0.16, LV[1], 0.25, '#4b6f56', 0.42, 0.26);
    crate(P, 0.3, LV[1], 0.25, '#3f6f8d', 0.42, 0.26);
    P.surface('paper').box('#b58f5e', 0.68, LV[1], 0.25, 0.28, 0.3, 0.34, 0.05).surface();
    const f = at(UE - 0.012, -16.86, -PI / 2);
    ['Camp list', 'Ropes', 'First aid'].forEach((_, k) =>
      A1.put([704 + [0, 0, 0][k], 563 + k * 154, 150, 60], f, 0.16, 0.06, -0.62 + k * 0.46, LV[1] + 0.09, 0.4225),
    );
    P.surface('plastic');
    for (let k = 0; k < 6; k++)
      P.ball(
        ['#e4c83a', '#d9d9d2'][k % 2],
        -0.7 + (k % 3) * 0.13,
        LV[1] + 0.2 + (k > 2) * 0.05,
        0.2 + (k > 2) * 0.12,
        [0.07, 0.05, 0.07],
        low ? 8 : 16,
      );
    P.surface();
    for (let k = 0; k < 4; k++) P.copy(BILLY[k % 3], -0.7 + k * 0.33, LV[2], 0.26, k);
    P.surface('metal')
      .lathe(
        '#4e5352',
        [
          [0, 0],
          [0.16, 0.004],
          [0.19, 0.03],
          [0.2, 0.04],
          [0.185, 0.034],
          [0, 0.01],
        ],
        0.66,
        LV[2],
        0.25,
        { seg: low ? 14 : 40 },
      )
      .lathe(
        '#565b5a',
        [
          [0, 0.02],
          [0.16, 0.024],
          [0.19, 0.05],
          [0.2, 0.06],
          [0.185, 0.054],
          [0, 0.03],
        ],
        0.66,
        LV[2],
        0.25,
        { seg: low ? 14 : 40 },
      )
      .surface();
    for (let k = 0; k < 3; k++) {
      const x = -0.66 + k * 0.33,
        c = [WHITE, BLUE, MANILA][k];
      P.surface('timber')
        .cyl('#a87a48', x, LV[3], 0.26, 0.13, 0.015, 0.13, low ? 12 : 32)
        .cyl('#a87a48', x, LV[3] + 0.17, 0.26, 0.13, 0.015, 0.13, low ? 12 : 32)
        .surface();
      rp.line(
        at4(...f(x, LV[3] + 0.022, 0.26), -PI / 2),
        Array.from({ length: (low ? 8 : 15) * 10 }, (_, q) => [
          cos(q * 0.628) * 0.095,
          (q / ((low ? 8 : 15) * 10)) * 0.14,
          sin(q * 0.628) * 0.095,
        ]),
        low ? 0.009 : 0.0052,
        c,
        { per: 1, s: low ? 4 : 6 },
      );
    }
    P.surface('plastic')
      .rbox('#c0392b', 0.36, LV[3], 0.26, 0.3, 0.2, 0.18, 0.02)
      .box('#f4f1e6', 0.36, LV[3] + 0.06, 0.352, 0.03, 0.09, 0.004)
      .box('#f4f1e6', 0.36, LV[3] + 0.09, 0.352, 0.09, 0.03, 0.0045)
      .rbox('#e0b23a', 0.7, LV[3], 0.26, 0.2, 0.1, 0.16, 0.03)
      .cyl('#23282a', 0.7, LV[3] + 0.03, 0.345, 0.035, 0.025, 0.035, 20, 0, PI / 2)
      .surface();
    s.copy(P, UE - 0.012, 0, -16.86, -PI / 2);
  }
  K.box(UE - 0.53, U1, -19.7, -15.94, 0, 1.95);
  ao(UE - 0.26, -17.82, 0.5, 3.74, 0.6, 0.16);
  // lion head, resting on top of the shelf between festivals
  {
    const b = new Den(),
      G2 = '#c8352b',
      Y2 = '#efc04a',
      W2 = '#f5efe0',
      n = low ? 14 : 40;
    b.surface('fabric').sheet(
      G2,
      I4,
      n,
      low ? 8 : 14,
      (a, q, o) => {
        const t = a * 2 * PI,
          p = q * PI * 0.54,
          r = 1 + 0.05 * sin(t * 6) * sin(p);
        o.set(sin(p) * sin(t) * 0.27 * r, cos(p) * 0.3 + 0.02, sin(p) * cos(t) * 0.24 * r);
      },
      { flip: true },
    );
    b.sheet(
      W2,
      I4,
      n,
      3,
      (a, q, o) => {
        const t = a * 2 * PI,
          k = 1 + q * 0.13 + 0.03 * sin(t * 22) * q;
        o.set(sin(t) * 0.268 * k, 0.0 - q * 0.075, cos(t) * 0.238 * k);
      },
      { flip: true },
    );
    for (const e of [-1, 1]) {
      b.surface('plastic')
        .ball(W2, e * 0.105, 0.17, 0.19, [0.066, 0.066, 0.05], low ? 12 : 28)
        .ball('#1b1b1a', e * 0.105, 0.17, 0.226, [0.03, 0.03, 0.018], low ? 10 : 22)
        .ball(Y2, e * 0.25, 0.22, 0.02, [0.03, 0.075, 0.055], low ? 8 : 20, 0, 0, e * 0.6);
      b.surface('fabric').tube(
        Y2,
        [
          [e * 0.03, 0.25, 0.19],
          [e * 0.1, 0.275, 0.19],
          [e * 0.185, 0.24, 0.155],
        ],
        (t) => 0.022 * (1 - 0.5 * t) + 0.004,
      );
      for (let k = 0; k < 4; k++) b.ball(k % 2 ? W2 : Y2, e * (0.045 + k * 0.045), 0.335 - k * 0.03, 0.03 - k * 0.01, 0.022, 10);
    }
    b.surface('plastic')
      .lathe(
        Y2,
        [
          [0, 0],
          [0.034, 0],
          [0.03, 0.05],
          [0.012, 0.11],
          [0, 0.13],
        ],
        0,
        0.3,
        0.02,
        { rx: 0.25, seg: 16 },
      )
      .ball('#1d1c1b', 0, 0.115, 0.265, [0.045, 0.03, 0.03], 18)
      .ball(Y2, 0, 0.225, 0.25, [0.035, 0.035, 0.012], 16);
    b.surface('fabric')
      .sheet(
        W2,
        I4,
        low ? 10 : 26,
        3,
        (a, q, o) => {
          const t = (a - 0.5) * 2.2;
          o.set(sin(t) * (0.262 + 0.012 * q), 0.085 - q * 0.05 + 0.008 * sin(a * 60) * q, cos(t) * (0.232 + 0.03 * q) + 0.012);
        },
        { flip: true },
      )
      .surface();
    const lion = piece(b, M.semi, UE - 0.29, LV[4] + 0.085, -16.7, -PI / 2),
      jb = new Den()
        .surface('fabric')
        .sheet(
          W2,
          I4,
          low ? 8 : 20,
          low ? 3 : 8,
          (a, q, o) => {
            const t = (a - 0.5) * 2.3;
            o.set(sin(t) * 0.19 * (1 - 0.1 * q), -0.02 - q * 0.05 * (1 - Math.abs(t) * 0.3), cos(t) * 0.2 * (1 - q * 0.75) + 0.05);
          },
          { flip: true },
        )
        .surface('plastic')
        .box('#c8352b', 0, -0.03, 0.17, 0.09, 0.012, 0.09)
        .surface(),
      jaw = jb.mesh(M.semi, false);
    lion.add(jaw);
    lion.userData.live = jaw.userData.live = true;
    let act = 0;
    const y0 = lion.position.y;
    ctx.button({
      mesh: lion,
      axis: '-y',
      travel: 0.012,
      name: 'Lion head',
      verb: 'pat',
      on: {
        press: (_, api) => {
          act = 2.4;
          api.sfx('drop');
          setTimeout(() => api.sfx('drop'), 260);
          setTimeout(() => api.sfx('drop'), 430);
          if (!api.flag('dhsLion')) {
            api.flag('dhsLion', 1);
            api.toast('The lion is resting until Chinese New Year.', 3);
          }
        },
      },
    });
    ctx.update((dt) => {
      if (!seen() || act <= 0) return;
      act = Math.max(0, act - dt);
      const k = Math.min(1, act * 2);
      jaw.rotation.x = k * 0.28 * Math.max(0, sin(act * 17));
      lion.rotation.z = k * 0.07 * sin(act * 8.5);
      lion.position.y = Math.max(y0, lion.position.y);
    });
  }
  {
    const trunk = (P, x, yy, c, L = 0.88, h = 0.36, d = 0.5) => {
        const E = '#6b6f6c';
        P.surface('metal')
          .box(c, x, yy, 0, L, h * 0.72, d)
          .box(c, x, yy + h * 0.735, 0, L + 0.006, h * 0.265, d + 0.006);
        for (const a of [-1, 1])
          for (const b of [-1, 1])
            for (const q of [0, h - 0.055]) P.box(E, x + a * (L / 2 - 0.022), yy + q - 0.002, b * (d / 2 - 0.022), 0.054, 0.059, 0.054);
        P.box('#30332f', x, yy + h * 0.715, 0, L - 0.01, h * 0.024, d - 0.01);
        for (const a of [-0.26, 0.26]) P.box('#c2a35a', x + a, yy + h * 0.6, d / 2 + 0.004, 0.05, 0.09, 0.014);
        P.box(E, x, yy + h * 0.62, d / 2 + 0.004, 0.08, 0.08, 0.014).surface();
      },
      P = new Den();
    trunk(P, 0, 0.045, '#39503f');
    trunk(P, 0.02, 0.41, '#2e4258', 0.84, 0.33);
    s.copy(P, UE - 0.29, 0, -15.42, -PI / 2);
    K.box(UE - 0.56, U1, -15.88, -14.97, 0, 0.75);
    ao(UE - 0.28, -15.42, 0.52, 0.9, 0.6, 0.1);
  }

  // which colour is which length: five sample sticks on the column by the rack
  {
    const P = new Den(),
      C = ['#ecebe2', '#3f7d4a', '#b0392c', '#22386b', '#1b1c1d'];
    P.surface('plywood').box('#d8b67e', 0, 1.36, 0.009, 0.27, 0.5, 0.016).surface();
    C.forEach((c, k) => {
      const x = -0.098 + k * 0.049,
        L = 0.16 + k * 0.065;
      P.surface('timber')
        .bar('#a67c4e', [x, 1.4, 0.03], [x, 1.4 + L, 0.03], 0.0125, low ? 6 : 14)
        .surface('plastic')
        .bar(c, [x, 1.399, 0.03], [x, 1.445, 0.03], 0.0133, low ? 6 : 14)
        .bar(c, [x, 1.4 + L - 0.045, 0.03], [x, 1.401 + L, 0.03], 0.0133, low ? 6 : 14)
        .surface();
    });
    s.copy(P, 33.85, 0, VS - 0.201, PI);
  }

  // ================= the cage: axes, saws, mallets. Locked
  const CG = [38.32, -12.32],
    GATE = [39.35, 40.25],
    CH = 2.5,
    WIRE = low ? 0.16 : 0.075;
  {
    const mesh = (ax, a, b, fix, y0, y1) => {
        const at2 = (t, yy) => (ax ? [t, yy, fix] : [fix, yy, t]),
          n = Math.round((b - a) / WIRE),
          k = Math.round((y1 - y0) / WIRE);
        m.surface('metal');
        for (let i = 1; i < n; i++) m.bar('#8f9a97', at2(a + ((b - a) * i) / n, y0), at2(a + ((b - a) * i) / n, y1), 0.0022, 4);
        for (let i = 1; i < k; i++) m.bar('#8f9a97', at2(a, y0 + ((y1 - y0) * i) / k), at2(b, y0 + ((y1 - y0) * i) / k), 0.0022, 4);
        m.surface();
      },
      bar = (p, q) => {
        const d = q.map((c, i) => c - p[i]),
          v = Math.abs(d[1]) > 0.01;
        s.surface('metal')
          .box(
            '#55665f',
            (p[0] + q[0]) / 2,
            Math.min(p[1], q[1]) - (v ? 0 : 0.02),
            (p[2] + q[2]) / 2,
            Math.abs(d[0]) + 0.04,
            Math.abs(d[1]) + (v ? 0 : 0.04),
            Math.abs(d[2]) + 0.04,
          )
          .surface();
      };
    const [cu, cv] = CG,
      X1 = UE - 0.03,
      Z1 = VS - 0.03;
    for (const [u, v] of [
      [cu, cv],
      [GATE[0] - 0.02, cv],
      [GATE[1] + 0.02, cv],
      [X1, cv],
      [cu, Z1],
      [cu, (cv + Z1) / 2],
    ]) {
      bar([u, y, v], [u, CH, v]);
      s.box('#3d4a45', u, y, v, 0.1, 0.012, 0.1);
    }
    for (const yy of [0.12, 1.25, CH - 0.02]) {
      bar([cu, yy, cv], [GATE[0] - 0.02, yy, cv]);
      bar([GATE[1] + 0.02, yy, cv], [X1, yy, cv]);
      bar([cu, yy, cv], [cu, yy, Z1]);
    }
    bar([GATE[0], CH - 0.02, cv], [GATE[1], CH - 0.02, cv]);
    mesh(1, cu, GATE[0] - 0.02, cv, 0.12, CH);
    mesh(1, GATE[1] + 0.02, X1, cv, 0.12, CH);
    mesh(0, cv, Z1, cu, 0.12, CH);
    K.wall([cu, cv], [GATE[0], cv], 0.08, 0, CH, false);
    K.wall([GATE[1], cv], [U1, cv], 0.08, 0, CH, false);
    K.wall([cu, cv], [cu, V1], 0.08, 0, CH, false);
    // what is inside
    const axe = (P, x, yy, z, L, c, mask) => {
        const k = L / 0.8;
        P.surface('timber')
          .tube(
            '#c69a5e',
            [
              [x + 0.012 * k, yy, z],
              [x + 0.004 * k, yy + 0.12 * k, z],
              [x - 0.007 * k, yy + 0.4 * k, z],
              [x, yy + 0.7 * k, z],
              [x, yy + 0.8 * k, z],
            ],
            (t) => 0.0165 * k * (1.12 - 0.25 * sin(t * PI)) + 0.002,
            { seg: 8 },
          )
          .surface('metal');
        const o = [
          [0.05, 0.035],
          [-0.03, 0.03],
          [-0.13, 0.075],
          [-0.14, 0],
          [-0.13, -0.062],
          [-0.03, -0.03],
          [0.05, -0.035],
        ].map(([a, b]) => [a * k, b * k]);
        P.prism(c, o, x, yy + 0.755 * k, z + 0.017 * k, 0.034 * k, { rx: -PI / 2, bevel: 0.006 });
        if (mask) P.surface('fabric').box('#7a4d2b', x - 0.118 * k, yy + 0.755 * k - 0.075 * k, z, 0.055 * k, 0.155 * k, 0.042 * k);
        P.surface();
      },
      mallet = (P, x, yy, z, ry = 0) => {
        const q = new Den()
          .surface('timber')
          .cyl('#b98c55', 0, 0, 0, 0.055, 0.15, 0.055, low ? 10 : 26)
          .bar('#c39a63', [0.05, 0.075, 0], [0.33, 0.075, 0], 0.013, 8)
          .surface('metal')
          .cyl('#83908b', 0, 0.02, 0, 0.0565, 0.014, 0.0565, low ? 10 : 26)
          .surface();
        P.copy(q, x, yy, z, ry);
      },
      P = new Den(),
      cu0 = (cu + UE) / 2;
    P.surface('plywood')
      .box('#b58a55', 0, 0.98, 0.014, 2.5, 1.0, 0.02)
      .surface('timber')
      .box('#6f4a28', 0, 1.72, 0.04, 2.4, 0.06, 0.04)
      .surface();
    for (let k = 0; k < 3; k++) {
      const x = -1.02 + k * 0.33;
      axe(P, x, 1.08, 0.075, 0.8, ['#a3372c', '#2f5d8a', '#a3372c'][k], true);
    }
    for (let k = 0; k < 4; k++) axe(P, 0.02 + k * 0.24, 1.36, 0.07, 0.44, ['#a3372c', '#3f7d4a', '#3f7d4a', '#a3372c'][k], k !== 2);
    for (let k = 0; k < 7; k++)
      P.surface('metal')
        .bar(
          '#83908b',
          [k < 3 ? -1.055 + k * 0.33 : -0.7 + k * 0.24 - 0.02, 1.7, 0.05],
          [k < 3 ? -1.055 + k * 0.33 : -0.7 + k * 0.24 - 0.02, 1.7, 0.1],
          0.005,
          6,
        )
        .surface();
    for (let k = 0; k < 2; k++) {
      const x = -1.0 + k * 0.62 + 0.25,
        yy = 2.12;
      P.surface('metal')
        .tube(
          k ? '#d8872c' : '#3f7d4a',
          [
            [x - 0.28, yy, 0.05],
            [x - 0.27, yy + 0.09, 0.05],
            [x - 0.15, yy + 0.15, 0.05],
            [x + 0.1, yy + 0.16, 0.05],
            [x + 0.26, yy + 0.07, 0.05],
            [x + 0.28, yy, 0.05],
          ],
          0.0095,
          { seg: 8 },
        )
        .box('#c9cecb', x, yy - 0.018, 0.05, 0.56, 0.02, 0.0016, 0, 0, 0, 0);
      P.surface('timber')
        .cyl('#6f4a28', x, yy + 0.083, 0.05, 0.012, 0.1, 0.012, 12, 0, PI / 2)
        .surface('metal');
      for (let q = 0; q < (low ? 0 : 38); q++)
        P.box('#c9cecb', x - 0.27 + q * 0.0146, yy - 0.024, 0.05, 0.008, 0.01, 0.0014, 0, 0, 0.78, 0);
      P.surface();
    }
    s.copy(P, cu0 - 0.12, 0, VS - 0.004, PI);
    const B2 = new Den();
    rack(B2, 1.7, 0.42, 1.5, [0.16, 0.62, 1.1, 1.5]);
    for (let k = 0; k < 5; k++) mallet(B2, -0.68 + k * 0.33, 1.1, 0.14, -PI / 2 + 0.05 * sin(k * 5));
    for (let k = 0; k < 5; k++) mallet(B2, -0.66 + k * 0.33, 0.62, 0.14, -PI / 2 + 0.06 * sin(k * 3));
    for (let k = 0; k < 2; k++) jerry(B2, -0.6 + k * 0.24, 0.16, 0.22, '#a3372c');
    crate(B2, 0.15, 0.16, 0.21, '#4b6f56', 0.42, 0.26, 0.32);
    crate(B2, 0.6, 0.16, 0.21, '#c9b037', 0.42, 0.26, 0.32);
    for (let k = 0; k < 3; k++) stove(B2, -0.6 + k * 0.2, 1.5, 0.2, '#2f5d8a');
    for (let k = 0; k < 3; k++)
      B2.surface('fabric')
        .rbox('#d8cda8', 0.25 + k * 0.17, 1.5, 0.2, 0.13, 0.05, 0.2, 0.02)
        .rbox('#d8cda8', 0.25 + k * 0.17, 1.548, 0.2, 0.125, 0.045, 0.19, 0.02)
        .surface();
    s.copy(B2, UE - 0.012, 0, -10.75, -PI / 2);
    K.box(UE - 0.45, U1, -11.62, -9.88, 0, 1.55);
    ao(UE - 0.22, -10.75, 0.42, 1.7, 0.6, 0.12);
    for (let k = 0; k < 4; k++) {
      const u = 38.62 + k * 0.1,
        z = VS - 0.12;
      s.surface('timber')
        .bar('#b98c55', [u, y + 0.3, z - 0.16], [u + 0.02, 1.0, z], 0.0155, 10)
        .surface('metal');
      s.box(k % 2 ? '#5c6664' : '#46504e', u, y, z - 0.2, 0.095, 0.32, 0.02, 0, 0.2)
        .box('#c39a63', u + 0.02, 0.97, z + 0.005, 0.1, 0.03, 0.032)
        .surface();
    }
    K.box(38.36, 39.06, VS - 0.36, V1, 0, 1.02);
    // gate, padlock, key
    const gb = new Den().surface('metal'),
      GW = GATE[1] - GATE[0] - 0.02;
    for (const [x0, y0, ww, h] of [
      [0.02, 0, 0.035, CH - 0.1],
      [GW - 0.02, 0, 0.035, CH - 0.1],
      [GW / 2, 0, GW, 0.035],
      [GW / 2, 1.15, GW, 0.035],
      [GW / 2, CH - 0.135, GW, 0.035],
    ])
      gb.box('#61746c', x0, y0, 0, ww, h, 0.035);
    for (let t = WIRE; t < GW - 0.03; t += WIRE) gb.bar('#8f9a97', [t, 0.03, 0], [t, CH - 0.12, 0], 0.0022, 4);
    for (let t = WIRE; t < CH - 0.14; t += WIRE) gb.bar('#8f9a97', [0.02, t, 0], [GW - 0.02, t, 0], 0.0022, 4);
    gb.box('#c9cecb', GW - 0.05, 1.02, 0.03, 0.12, 0.05, 0.014);
    const gate = piece(gb, M.metal, GATE[0] + 0.01, 0.075, cv, 0);
    s.box('#b0392c', 38.83, 1.44, cv + 0.026, 0.46, 0.09, 0.008);
    A2.put([852, 994, 172, 30], at(38.83, cv + 0.026, PI), 0.45, 0.08, 0, 1.445, 0.0045);
    A2.put([852, 994, 172, 30], at(38.83, cv - 0.026, PI), 0.45, 0.08, 0, 1.445, 0.0045);
    s.box('#b0392c', 38.83, 1.44, cv - 0.026, 0.46, 0.09, 0.008);
    const pb = new Den()
        .surface('metal')
        .rbox('#c2a35a', 0, -0.055, 0, 0.055, 0.05, 0.022, 0.006)
        .tube(
          '#d4d8d6',
          [
            [-0.017, -0.008, 0],
            [-0.017, 0.022, 0],
            [0, 0.038, 0],
            [0.017, 0.022, 0],
            [0.017, -0.008, 0],
          ],
          0.0045,
        ),
      lock = piece(pb, M.metal, GATE[1] - 0.06, 1.1, cv - 0.045, 0);
    K.cage = { open: false };
    const sol = K.wall([GATE[0] + 0.02, cv], [GATE[1] - 0.02, cv], 0.05, 0, CH, false),
      gh = ctx.hinge({
        mesh: gate,
        axis: 'y',
        min: -1.75,
        max: 0,
        mass: 9,
        solid: sol,
        name: 'Cage',
        push: false,
        when: () => K.cage.open,
        on: { open: (h, _, api) => api?.sfx?.('snap') },
      }),
      unlock = (api, quiet) => {
        if (K.cage.open) return;
        K.cage.open = true;
        lock.visible = false;
        if (quiet) {
          slot.remove?.();
          return;
        }
        api?.flag('dhsCage', 1);
        api?.sfx('snap');
        api?.toast('Open. Count them out, count them in.', 3);
        gh.move?.(-1.5);
      };
    const keyB = new Den()
        .surface('metal')
        .cyl('#c9b26a', 0, 0.002, 0, 0.016, 0.004, 0.016, 20)
        .box('#c9b26a', 0.035, 0.002, 0, 0.045, 0.0035, 0.007)
        .box('#c9b26a', 0.05, 0.002, 0.005, 0.012, 0.0035, 0.007)
        .surface('fabric')
        .rbox('#b0392c', -0.035, 0, 0, 0.05, 0.008, 0.024, 0.003),
      key = piece(keyB, M.metal, 40.02, 0.69, -13.75, 0.3),
      P2 = K.at(GATE[1] - 0.06, 1.05, cv - 0.06);
    const spot = K.spot({
      id: 'dhs-cage',
      at: [GATE[1] - 0.2, 0, cv - 0.35],
      r: 1.25,
      text: 'Cage, locked',
      act: async (api) => {
        if (ctx.hands?.held?.name === 'Cage key') {
          {
            const k = ctx.hands.held;
            ctx.hands.putDown?.();
            k.remove?.();
          }
          unlock(api);
          return;
        }
        api.sfx('bad');
        api.toast('Axes and mallets. The key is in your desk drawer.', 3);
      },
    });
    void spot;
    const caught = () => {
      const P = globalThis.__leme?.P;
      if (K.cage.open || !P || P.y > 2.4) return false;
      const a = P.x - X0,
        u = a * CA - P.z * SA,
        v = a * SA + P.z * CA;
      return u > cu && v > cv && u < U1 && v < V1;
    };
    K.spot({
      id: 'dhs-cage-in',
      at: [(cu + UE) / 2, 0, (cv + VS) / 2],
      r: 3,
      text: 'Get me out',
      when: caught,
      act: (api) => {
        const P = globalThis.__leme.P,
          q = K.at(39.8, y, cv - 0.75);
        P.x = q[0];
        P.z = q[2];
        P.y = y;
        api.sfx('snap');
        api.toast('Over the top and down again. Nobody saw.', 3);
      },
    });
    const slot = ctx.slot({
      at: [P2[0], 1.02, P2[2]],
      r: 0.4,
      accepts: 'key',
      swallow: true,
      name: 'Padlock',
      on: {
        put: (_, api) => {
          unlock(api);
          slot.remove?.();
        },
      },
    });
    const SP = ctx.spots.at(-2)?.id === 'dhs-cage' ? ctx.spots.at(-2) : ctx.spots.at(-1),
      at0 = SP.at;
    ctx.update(() => {
      if (!seen()) return;
      if (!K.cage.open && globalThis.__leme?.S?.flags?.dhsCage) unlock(null, true);
      SP.at = K.cage.open || caught() ? [0, -99, 0] : at0;
      SP.text = ctx.hands?.held?.name === 'Cage key' ? 'Unlock the cage' : 'Cage, locked';
    });
    K.cage.key = key;
    void P2;
  }

  // ================= Leme's desk, photos, cups
  const DU = 40.15,
    DV = -14.05;
  {
    const P = new Den();
    P.surface('timber')
      .box('#8a5a34', 0, 0.735, 0, 0.72, 0.034, 1.5)
      .surface('plywood')
      .box('#a0703f', -0.3, 0.09, 0, 0.022, 0.645, 1.36)
      .box('#a0703f', 0.02, 0.05, -0.7, 0.64, 0.685, 0.025)
      .box('#a0703f', 0.02, 0.05, 0.7, 0.64, 0.685, 0.025)
      .box('#a0703f', 0.03, 0.05, 0.24, 0.6, 0.685, 0.02)
      .box('#a0703f', 0.03, 0.05, 0.47, 0.58, 0.02, 0.44)
      .box('#925f34', 0.335, 0.07, 0.47, 0.018, 0.21, 0.43)
      .box('#925f34', 0.335, 0.29, 0.47, 0.018, 0.21, 0.43)
      .surface('metal')
      .box('#c2a35a', 0.35, 0.165, 0.47, 0.012, 0.012, 0.1)
      .box('#c2a35a', 0.35, 0.385, 0.47, 0.012, 0.012, 0.1)
      .surface();
    P.box('#2f4a3a', 0.08, 0.77, -0.05, 0.42, 0.004, 0.62, 0, 0, 0, 0.001)
      .box('#f7f3e6', 0.1, 0.774, -0.03, 0.21, 0.006, 0.3, 0.05)
      .box('#7a2f28', 0.02, 0.774, -0.36, 0.2, 0.028, 0.27, -0.12)
      .box('#f1ead6', 0.022, 0.778, -0.359, 0.192, 0.02, 0.262, -0.12, 0, 0, 0)
      .surface('plastic')
      .lathe(
        '#2b5a4a',
        [
          [0, 0],
          [0.036, 0],
          [0.038, 0.09],
          [0.034, 0.09],
          [0.032, 0.008],
          [0, 0.008],
        ],
        -0.22,
        0.769,
        0.33,
        { seg: low ? 10 : 26 },
      )
      .surface();
    for (let k = 0; k < 4; k++)
      P.bar(
        ['#22282b', '#b0392c', '#2a5a9a', '#d8b04a'][k],
        [-0.22 + 0.012 * (k % 2), 0.78, 0.33 + 0.01 * (k - 1.5)],
        [-0.225 + 0.03 * sin(k * 2), 0.925 + 0.01 * k, 0.33 + 0.028 * cos(k * 2)],
        0.0042,
        6,
      );
    P.surface('metal')
      .lathe(
        '#38423e',
        [
          [0, 0],
          [0.085, 0],
          [0.088, 0.008],
          [0.04, 0.02],
          [0.012, 0.026],
          [0, 0.026],
        ],
        -0.18,
        0.769,
        0.58,
        { seg: low ? 14 : 32 },
      )
      .tube(
        '#38423e',
        [
          [-0.18, 0.79, 0.58],
          [-0.2, 0.95, 0.6],
          [-0.16, 1.08, 0.57],
          [-0.06, 1.12, 0.5],
        ],
        0.008,
        { seg: 8 },
      )
      .lathe(
        '#2f6b50',
        [
          [0.085, 0],
          [0.07, 0.035],
          [0.035, 0.06],
          [0.012, 0.075],
          [0, 0.076],
        ],
        -0.03,
        1.045,
        0.48,
        { rx: -0.1, rz: 0.35, seg: low ? 14 : 36 },
      )
      .lathe(
        '#efe9d2',
        [
          [0.082, 0.001],
          [0.066, 0.033],
          [0.03, 0.056],
          [0, 0.058],
        ],
        -0.03,
        1.045,
        0.48,
        { rx: -0.1, rz: 0.35, seg: low ? 14 : 36, inside: true },
      )
      .surface();
    P.surface('fabric')
      .lathe(
        '#7a2030',
        [
          [0, 0.0],
          [0.1, 0.002],
          [0.128, 0.018],
          [0.135, 0.034],
          [0.11, 0.05],
          [0.05, 0.058],
          [0, 0.058],
        ],
        0.16,
        0.769,
        0.46,
        { seg: low ? 14 : 36, rz: 0.06 },
      )
      .surface();
    P.box('#caa24a', 0.27, 0.79, 0.5, 0.006, 0.03, 0.026);
    P.surface('timber')
      .prism(
        '#6f4a28',
        [
          [-0.03, -0.13],
          [0.03, -0.13],
          [0.03, 0.13],
          [-0.03, 0.13],
        ],
        -0.27,
        0.769,
        -0.1,
        0.05,
      )
      .surface();
    s.copy(P, DU, 0, DV);
    A2.put([852, 968, 86, 26], at(DU - 0.3015, DV - 0.1, -PI / 2), 0.15, 0.045, 0, 0.772, 0);
    K.box(DU - 0.36, DU + 0.36, DV - 0.75, DV + 0.75, 0, 0.769);
    ao(DU, DV, 0.7, 1.46, 0.6, 0.14);
    // the drawer with the key
    const db = new Den()
      .surface('plywood')
      .box('#c8a26c', 0, 0, 0, 0.5, 0.01, 0.4)
      .box('#c8a26c', -0.245, 0, 0, 0.012, 0.09, 0.4)
      .surface('timber')
      .box('#925f34', 0.255, -0.03, 0, 0.018, 0.19, 0.43);
    for (const e of [-1, 1]) db.surface('plywood').box('#c8a26c', 0, 0, e * 0.195, 0.5, 0.09, 0.012);
    db.surface('metal')
      .box('#c2a35a', 0.27, 0.055, 0, 0.012, 0.012, 0.1)
      .surface()
      .box('#f1ead6', -0.1, 0.0105, -0.06, 0.2, 0.006, 0.14, 0.2)
      .rbox('#d8b04a', -0.06, 0.0105, 0.13, 0.09, 0.02, 0.035, 0.006, 0.4);
    const dr = piece(db, M.semi, DU + 0.08, 0.545, DV + 0.47);
    ctx.slider({ mesh: dr, axis: 'x', max: 0.36, mass: 3, name: 'Drawer' });
    const key = K.cage.key;
    K.set(key, DU + 0.2, 0.557, DV + 0.42, 0.5, g);
    ctx.thing({ mesh: key, at: K.at(DU + 0.2, 0.557, DV + 0.42), mass: 0.05, kind: 'key', stuff: 'metal', name: 'Cage key', back: 20 });
    K.box(U0, U1, V0, V1, top, FH - 0.06);
    // bell
    const bb = new Den()
        .surface('metal')
        .lathe(
          '#2f3431',
          [
            [0, 0],
            [0.045, 0],
            [0.046, 0.008],
            [0.04, 0.012],
            [0, 0.012],
          ],
          0,
          0,
          0,
          { seg: 28 },
        )
        .lathe(
          '#d8c27a',
          [
            [0.04, 0.013],
            [0.041, 0.02],
            [0.034, 0.04],
            [0.016, 0.052],
            [0, 0.054],
          ],
          0,
          0,
          0,
          { seg: 32 },
        )
        .cyl('#e9e6da', 0, 0.054, 0, 0.007, 0.012, 0.006, 12),
      bell = piece(bb, M.metal, DU + 0.14, 0.7695, DV - 0.58);
    ctx.button({
      mesh: bell,
      axis: '-y',
      travel: 0.003,
      name: 'Bell',
      sound: 'glass',
      pitch: 1.6,
      on: {
        press: (_, api) => {
          api.sfx('note');
          K.squad?.say?.(K.squad.kids?.[0], 'Yes, Leme!');
        },
      },
    });
    // chair
    const C = new Den();
    C.surface('timber')
      .box('#8a5a34', 0, 0.43, 0, 0.46, 0.03, 0.44)
      .surface('fabric')
      .rbox('#3f5c4a', 0, 0.455, 0, 0.42, 0.04, 0.4, 0.018)
      .surface('timber');
    for (const x of [-0.2, 0.2]) {
      C.box('#7a4d2b', x, 0.045, 0.19, 0.04, 0.6, 0.04)
        .box('#7a4d2b', x, 0.045, -0.2, 0.04, 1.02, 0.036, 0, -0.06)
        .box('#8a5a34', x, 0.64, 0.0, 0.055, 0.025, 0.44)
        .box('#7a4d2b', x, 0.18, 0, 0.025, 0.03, 0.36);
    }
    for (const yy of [0.62, 0.75, 0.88]) C.box('#8a5a34', 0, yy, -0.215 - (yy - 0.6) * 0.06, 0.37, 0.07, 0.016, 0, -0.06);
    C.box('#8a5a34', 0, 1.0, -0.237, 0.44, 0.08, 0.026, 0, -0.06).surface();
    const cu = 40.98;
    s.copy(C, cu, 0, DV - 0.12, -PI / 2);
    K.box(cu - 0.22, cu + 0.25, DV - 0.35, DV + 0.11, 0, 0.46);
    K.rect(cu - 0.22, cu + 0.25, DV - 0.35, DV + 0.11, 0.49);
    ao(cu, DV - 0.12, 0.42, 0.42, 0.42, 0.1);
    K.seat(cu, y, DV - 0.12, -PI / 2, {
      height: 0.45,
      kind: 'chair',
      name: "Leader's chair",
      on: {
        sit: (_, api) => {
          if (!api.flag('dhsDesk')) {
            api.flag('dhsDesk', 1);
            api.fx({ sanity: 5 });
            api.toast('Your chair. Nobody else dares.', 3);
          }
        },
      },
    });
  }
  const PH = [
    [0, 0, 512, 300, -14.75, 1.68, 0.62, 'Gateway camp. It stood for four days. We counted.'],
    [512, 0, 512, 300, -13.97, 1.68, 0.62, 'The whole troop. Nobody blinked. Leme had asked.'],
    [0, 300, 340, 240, -14.95, 2.19, 0.42, 'First patrol leaders. Same smile, better knots.'],
    [340, 300, 340, 240, -14.36, 2.19, 0.42, 'Last evening of camp. Everybody smelled of smoke.'],
    [680, 300, 344, 240, -13.77, 2.19, 0.42, 'Three who carried the longest spar. No reason. They just did.'],
  ];
  for (const [x, yy, ww, hh, v, yc, W0] of PH) {
    const H0 = (W0 * hh) / ww,
      f = at(UE - 0.004, v, -PI / 2),
      P = new Den();
    P.surface('paper')
      .box('#f3eedf', 0, yc - H0 / 2 - 0.035, 0.008, W0 + 0.07, H0 + 0.07, 0.01, 0, 0, 0, 0)
      .surface('timber');
    for (const e of [-1, 1])
      P.box('#3f2c1c', e * (W0 / 2 + 0.045), yc - H0 / 2 - 0.055, 0.014, 0.024, H0 + 0.11, 0.026).box(
        '#3f2c1c',
        0,
        yc + (e > 0 ? H0 / 2 + 0.033 : -H0 / 2 - 0.057),
        0.014,
        W0 + 0.114,
        0.024,
        0.0255,
      );
    s.copy(P, UE - 0.004, 0, v, -PI / 2);
    A2.put([x, yy, ww, hh], f, W0, H0, 0, yc - H0 / 2, 0.0142);
  }
  {
    const f = at(UE - 0.006, -13.75, -PI / 2),
      P = new Den(),
      n = low ? 12 : 36,
      cup = (x, yy, k, c, two) => {
        P.surface('timber')
          .box('#2f231a', x, yy, 0.12, 0.09 * k, 0.045 * k, 0.09 * k)
          .surface('metal')
          .lathe(
            c,
            [
              [0, 0],
              [0.03, 0],
              [0.032, 0.006],
              [0.008, 0.02],
              [0.007, 0.05],
              [0.014, 0.058],
              [0.04, 0.08],
              [0.052, 0.12],
              [0.054, 0.15],
              [0.05, 0.15],
              [0.046, 0.12],
              [0.03, 0.085],
              [0, 0.075],
            ].map((p) => p.map((q) => q * k)),
            x,
            yy + 0.045 * k,
            0.12,
            { seg: n },
          );
        if (two)
          for (const e of [-1, 1])
            P.tube(
              c,
              [
                [x + e * 0.05 * k, yy + 0.18 * k, 0.12],
                [x + e * 0.085 * k, yy + 0.175 * k, 0.12],
                [x + e * 0.08 * k, yy + 0.135 * k, 0.12],
                [x + e * 0.042 * k, yy + 0.128 * k, 0.12],
              ],
              0.0045 * k,
              { seg: 6 },
            );
        P.surface();
      };
    P.surface('timber').box('#6f4a28', 0, 1.18, 0.11, 2.3, 0.026, 0.22).surface('metal');
    for (const x of [-0.9, 0, 0.9])
      P.box('#55665f', x, 1.09, 0.012, 0.025, 0.09, 0.02).bar('#55665f', [x, 1.1, 0.02], [x, 1.175, 0.17], 0.006, 6);
    P.surface();
    [
      [-1, 1, '#d8b04a', 1],
      [-0.76, 0.78, '#c9cecb', 0],
      [-0.5, 1.25, '#d8b04a', 1],
      [0.3, 0.8, '#b98a5a', 0],
      [0.55, 1.1, '#c9cecb', 1],
      [0.85, 0.9, '#d8b04a', 0],
    ].forEach(([x, k, c, t]) => cup(x, 1.206, k, c, t));
    for (const x of [-0.22, 0.05])
      P.surface('timber')
        .prism(
          '#5a3820',
          [
            [-0.09, -0.1],
            [0.09, -0.1],
            [0.09, 0.02],
            [0.05, 0.08],
            [0, 0.11],
            [-0.05, 0.08],
            [-0.09, 0.02],
          ].map(([a, b]) => [a, -b]),
          x,
          1.31,
          0.03,
          0.018,
          { rx: PI / 2 - 0.12 },
        )
        .surface('metal')
        .cyl('#d8b04a', x, 1.33 - 0.004, 0.06, 0.055, 0.008, 0.055, n, 0, PI / 2 - 0.12)
        .surface();
    s.copy(P, UE - 0.006, -0.02, -13.75, -PI / 2);
    void f;
  }
  // troop colours on a stand
  {
    const u = 41.9,
      v = -12.72;
    s.surface('metal')
      .lathe(
        '#3a403d',
        [
          [0, 0],
          [0.15, 0],
          [0.155, 0.015],
          [0.05, 0.045],
          [0.03, 0.09],
          [0, 0.09],
        ],
        u,
        y,
        v,
        { seg: low ? 14 : 36 },
      )
      .surface('timber')
      .bar('#7a4d2b', [u, 0.1, v], [u, 2.5, v], 0.016, low ? 8 : 18)
      .surface('metal')
      .ball('#c9a24a', u, 2.52, v, 0.03, 18)
      .surface();
    const cl = new Den()
        .surface('fabric')
        .sheet(
          '#5c3f7a',
          I4,
          low ? 16 : 60,
          low ? 6 : 16,
          (a, b, o) => {
            const f = a * 1.7 * PI - 2.2,
              k = Math.min(1, b * 1.6),
              r = 0.022 + k * (0.05 + 0.045 * a) * (1 + 0.3 * sin(a * 24));
            o.set(u + cos(f) * r, 2.42 - b * (0.86 + 0.24 * sin(a * PI)) - a * 0.05, v + sin(f) * r);
          },
          { both: true },
        )
        .surface(),
      cloth = K.put(cl, M.semi, g, false),
      at = K.at(u, 1.9, v);
    ctx.update(() => {
      const c = globalThis.__leme?.camera?.position;
      if (c && seen()) cloth.visible = Math.hypot(c.x - at[0], c.z - at[2]) > 1.15;
    });
    K.disc(u, v, 0.15, 0, 2.5);
    ao(u, v, 0.3, 0.3, 0.5, 0.06);
  }

  // ================= the big table: work in progress
  const TU = 33.2,
    TV = -15.65;
  {
    const P = new Den();
    P.surface('timber');
    for (let k = 0; k < 5; k++) P.box(['#b98c55', '#b08450', '#bd9159'][k % 3], -0.36 + k * 0.18, 0.72, 0, 0.174, 0.04, 2.4);
    for (const e of [-1, 1]) {
      P.box('#8d6238', 0, 0.655, e * 0.95, 0.84, 0.06, 0.07);
      for (const q of [-1, 1]) P.box('#8d6238', q * 0.3, 0.045, e * 0.95, 0.07, 0.62, 0.06, 0, 0, q * 0.12);
      P.box('#8d6238', 0, 0.25, e * 0.95, 0.66, 0.06, 0.05);
    }
    P.box('#8d6238', 0, 0.255, 0, 0.05, 0.05, 1.86);
    for (const q of [-1, 1]) {
      P.box('#b08450', q * 0.8, 0.41, 0, 0.28, 0.038, 2.2);
      for (const e of [-1, 1])
        P.box('#8d6238', q * 0.8, 0.045, e * 0.85, 0.24, 0.37, 0.045).box('#8d6238', q * 0.8, 0.2, e * 0.42, 0.04, 0.05, 0.84);
    }
    P.surface();
    s.copy(P, TU, 0, TV);
    K.box(TU - 0.45, TU + 0.45, TV - 1.2, TV + 1.2, 0, 0.76);
    K.rect(TU - 0.45, TU + 0.45, TV - 1.2, TV + 1.2, 0.76);
    ao(TU, TV, 0.86, 2.3, 0.4, 0.25);
    for (const q of [-1, 1]) {
      K.box(TU + q * 0.8 - 0.14, TU + q * 0.8 + 0.14, TV - 1.1, TV + 1.1, 0, 0.448);
      K.rect(TU + q * 0.8 - 0.14, TU + q * 0.8 + 0.14, TV - 1.1, TV + 1.1, 0.448);
      ao(TU + q * 0.8, TV, 0.26, 2.15, 0.42, 0.08);
      for (const e of q < 0 ? [-0.55, 0.55] : [-0.85])
        K.seat(TU + q * 0.8, y, TV + e, (-q * PI) / 2, {
          height: 0.405,
          name: 'Bench',
          when: () => globalThis.__leme?.act?.id !== 'dhs-knot',
        });
    }
    // a little gateway of sticks: the model for the whiteboard
    const mu = TU + 0.05,
      mv = TV - 0.72,
      S1 = new Den(),
      st = (a, b, r = 0.0055) => S1.surface('timber').bar('#c39a63', a, b, r, low ? 5 : 10);
    S1.surface('plywood').box('#d8b67e', 0, 0, 0, 0.56, 0.016, 0.36).surface();
    for (const e of [-1, 1]) {
      for (const z of [-0.1, 0.1]) st([e * 0.2, 0.012, z], [e * 0.12, 0.46, z * 0.35], 0.0065);
      st([e * 0.19, 0.08, -0.12], [e * 0.19, 0.08, 0.12]);
      st([e * 0.155, 0.27, -0.085], [e * 0.155, 0.27, 0.085]);
      st([e * 0.195, 0.07, -0.1], [e * 0.155, 0.28, 0.062], 0.0045);
      st([e * 0.2, 0.07, 0.1], [e * 0.16, 0.28, -0.062], 0.0045);
      st([e * 0.13, 0.4, -0.05], [e * 0.13, 0.4, 0.05]);
    }
    for (const z of [-0.043, 0.043]) {
      st([-0.2, 0.41, z], [0.2, 0.41, z]);
      st([-0.2, 0.33, z * 1.25], [0.2, 0.33, z * 1.25]);
      for (let k = 0; k < 4; k++) st([-0.11 + k * 0.06, 0.33, z * 1.2], [-0.07 + k * 0.06, 0.41, z * 1.05], 0.004);
    }
    for (const e of [-1, 1])
      for (const z of [-1, 1])
        for (const [q, r] of [
          [0.08, 0.105],
          [0.27, 0.067],
          [0.41, 0.045],
        ])
          S1.surface('fabric')
            .ball('#c9ae78', e * (0.2 - (q / 0.46) * 0.08), q, z * r, [0.0085, 0.0085, 0.0085], 8)
            .surface();
    s.copy(S1, mu, 0.76, mv, 0.12);
    ao(0, 0, 0, 0, 0, 0);
    // the kitchen shelter every patrol starts with: ridge dark blue, uprights red, legs green
    {
      const M2 = new Den(),
        pole = (a, b, c, r = 0.0055) => {
          const d = b.map((q, k) => q - a[k]),
            l = Math.hypot(...d),
            e = (k) => a.map((q, i) => q + d[i] * k);
          M2.surface('timber')
            .bar('#b08a5c', a, b, r, low ? 5 : 10)
            .surface('plastic')
            .bar(c, e(-0.002 / l), e(0.022 / l), r * 1.12, low ? 5 : 10)
            .bar(c, e(1 - 0.022 / l), e(1 + 0.002 / l), r * 1.12, low ? 5 : 10)
            .surface();
        },
        HX = 0.16,
        HZ = 0.105,
        HR = 0.25,
        HE = 0.165;
      M2.surface('plywood').box('#d8b67e', 0, 0, 0, 0.56, 0.016, 0.32).surface();
      pole([-0.215, HR, 0], [0.215, HR, 0], '#22386b', 0.006);
      for (const e of [-1, 1]) {
        pole([e * HX, 0.014, 0], [e * HX, HR - 0.004, 0], '#b0392c');
        for (const z of [-1, 1]) {
          pole([e * HX, 0.014, z * HZ], [e * HX, HE, z * HZ], '#3f7d4a', 0.005);
          M2.surface('timber')
            .bar('#6f4a28', [e * 0.245, 0.012, z * 0.135], [e * 0.252, 0.036, z * 0.139], 0.003, 5)
            .bar('#6f4a28', [e * 0.1, 0.012, z * 0.147], [e * 0.1, 0.036, z * 0.152], 0.003, 5)
            .surface();
          if (!low)
            M2.surface('fabric')
              .bar('#d8bd88', [e * 0.19, HE + 0.004, z * HZ * 1.12], [e * 0.249, 0.03, z * 0.137], 0.0012, 4)
              .bar('#d8bd88', [e * 0.1, HE + 0.002, z * HZ * 1.12], [e * 0.1, 0.03, z * 0.15], 0.0012, 4)
              .surface();
        }
        M2.surface('fabric')
          .ball('#c9ae78', e * HX, HR, 0, [0.0095, 0.0095, 0.0095], 8)
          .surface();
      }
      M2.surface('fabric')
        .sheet(
          '#6d7f72',
          I4,
          low ? 4 : 14,
          low ? 4 : 16,
          (a, b, o) => {
            const z = (b - 0.5) * 2,
              k = Math.abs(z);
            o.set((a - 0.5) * 0.4, HR + 0.0075 - k * (HR - HE) - 0.006 * sin(a * PI) * sin(k * PI), z * HZ * 1.13);
          },
          { both: true },
        )
        .surface();
      s.copy(M2, TU + 0.03, 0.76, TV + 0.98, 0.04);
    }
    // rope end, knife-free: string balls, stick ends, a half done lashing
    s.surface('timber')
      .cyl('#a67c4e', TU - 0.16, 0.78 - 0.3, TV + 0.58, 0.02, 0.6, 0.02, low ? 8 : 20, 0.3, 0, PI / 2)
      .cyl('#b98c55', TU - 0.16, 0.82 - 0.2, TV + 0.58, 0.02, 0.4, 0.02, low ? 8 : 20, 0.3 + PI / 2, 0, PI / 2)
      .surface();
    rp.line(at4(TU - 0.16, 0.78, TV + 0.58, 0.3, -PI / 2, PI / 2), squareLash(0.02, 0.0036, 3, 1), 0.0036, MANILA, {
      per: low ? 2 : 3,
      s: low ? 4 : 6,
    });
    rp.line(
      I4,
      [
        [TU - 0.12, 0.79, TV + 0.58],
        [TU - 0.02, 0.765, TV + 0.5],
        [TU + 0.1, 0.7645, TV + 0.62],
        [TU + 0.04, 0.7645, TV + 0.72],
        [TU + 0.18, 0.7645, TV + 0.74],
        [TU + 0.3, 0.7645, TV + 0.6],
      ],
      0.0036,
      MANILA,
      { per: low ? 2 : 5, s: low ? 4 : 6 },
    );
    for (const [q, c] of [
      [0, MANILA],
      [1, WHITE],
    ]) {
      const p = [];
      for (let k = 0; k < (low ? 30 : 140); k++) {
        const a = k * 0.62,
          t = k * 0.043;
        p.push([0.045 * (cos(a) * cos(t)), 0.045 + 0.043 * sin(a), 0.045 * (cos(a) * sin(t))]);
      }
      rp.line(at4(TU + 0.26 - q * 0.02, 0.761, TV - 0.18 + q * 0.12), p, 0.004, c, { per: 1, s: low ? 4 : 5 });
    }
  }
  // open patrol box to check: one thing may be missing
  const KIT = ['Mallet', 'Rope', 'Mess tin', 'Torch', 'Pegs', 'First aid kit'];
  let kitN = [],
    kitAll = null;
  {
    const bu = TU,
      bv = TV + 0.12,
      b0 = 0.761,
      P = new Den(),
      c = '#4b7735',
      bw = 0.5,
      bd = 0.4,
      bh = 0.2;
    P.surface('plywood').box('#c8a26c', 0, 0, 0, bw, 0.012, bd);
    for (const e of [-1, 1])
      P.box(c, e * (bw / 2 - 0.007), 0, 0, 0.014, bh, bd)
        .box(c, 0, 0, e * (bd / 2 - 0.007), bw - 0.028, bh, 0.014)
        .box('#c8a26c', e * 0.083, 0.012, 0, 0.008, 0.1, bd - 0.03);
    P.box('#c8a26c', 0, 0.012, 0, bw - 0.03, 0.1, 0.008).surface();
    s.copy(P, bu, b0, bv, PI / 2);
    const items = [
      (q) => {
        q.surface('timber').cyl('#b98c55', 0, 0, 0, 0.034, 0.075, 0.034, 24).bar('#c39a63', [0, 0.037, 0.03], [0, 0.037, 0.13], 0.009, 10);
      },
      (q) => {
        for (let k = 0; k < 5; k++)
          q.surface('fabric').add(
            new T.TorusGeometry(0.046 - k * 0.003, 0.0065, low ? 4 : 8, low ? 14 : 28),
            k % 2 ? '#d8bd88' : '#cfb27a',
            0.002 * k,
            0.008 + k * 0.011,
            0,
            0,
            PI / 2,
          );
      },
      (q) => q.copy(mess, 0, 0, 0, PI / 2, 0.72),
      (q) => {
        q.surface('plastic')
          .cyl('#d8872c', 0, 0.018 - 0.055, 0, 0.0165, 0.11, 0.0165, 20, PI / 2, 0, PI / 2)
          .cyl('#23282a', 0, 0.02 - 0.0175, -0.07, 0.018, 0.035, 0.026, 24, 0, PI / 2);
      },
      (q) => {
        for (let k = 0; k < 7; k++)
          q.surface('metal').bar(
            '#aab1ae',
            [-0.045 + k * 0.014, 0.006 + (k % 2) * 0.006, -0.07],
            [-0.04 + k * 0.014, 0.006 + (k % 2) * 0.006, 0.075],
            0.004,
            6,
          );
      },
      (q) =>
        q
          .surface('fabric')
          .rbox('#b0392c', 0, 0, 0, 0.12, 0.05, 0.13, 0.016)
          .surface('plastic')
          .box('#f4f1e6', 0, 0.0495, 0, 0.05, 0.002, 0.016, 0, 0, 0, 0)
          .box('#f4f1e6', 0, 0.0495, 0, 0.016, 0.0024, 0.05, 0, 0, 0, 0),
    ];
    const all = new Den();
    kitN = items.map((f, k) => {
      const q = new Den();
      f(q);
      const x = ((k % 3) - 1) * 0.163,
        z = (k < 3 ? -1 : 1) * 0.095,
        p = at(bu, bv, PI / 2)(x, b0 + 0.013, z);
      all.copy(q, x, 0, z);
      const o = piece(q, M.semi, p[0], p[1], p[2], PI / 2);
      o.visible = false;
      return o;
    });
    kitAll = piece(all, M.semi, bu, b0 + 0.013, bv, PI / 2);
    const lb = new Den()
        .surface('plywood')
        .box(c, 0, 0, bd / 2, bw + 0.012, 0.022, bd + 0.012)
        .box('#37592a', 0, 0.022, bd / 2, bw * 0.6, 0.004, 0.06)
        .surface('metal')
        .box('#9aa09c', 0, -0.03, bd + 0.008, 0.04, 0.05, 0.006),
      hp = at(bu, bv, PI / 2)(0, b0 + bh + 0.001, -bd / 2),
      lid = piece(lb, M.semi, hp[0], hp[1], hp[2], PI / 2);
    lid.rotateX(-1.75);
    K.box(bu - 0.21, bu + 0.21, bv - 0.26, bv + 0.26, 0.7, 0.96);
  }

  // ================= dirt, then everything into the room
  const dirt = canvas(1024, 1024, (c) => {
    c.clearRect(0, 0, 1024, 1024);
    sd = 5;
    const G = (x, yy, r, a, col = '34,26,16', sx = 1) => {
      const q = c.createRadialGradient(0, 0, 0, 0, 0, r);
      q.addColorStop(0, `rgba(${col},${a})`);
      q.addColorStop(1, `rgba(${col},0)`);
      c.save();
      c.translate(x, yy);
      c.scale(sx, 1);
      c.fillStyle = q;
      c.fillRect(-r, -r, r * 2, r * 2);
      c.restore();
    };
    c.save();
    c.beginPath();
    c.rect(0, 0, 1024, FHp);
    c.clip();
    for (let i = 0; i < 90; i++) G(R(0, 1024), R(0, FHp), R(30, 130), R(0.04, 0.13));
    for (const [u, v, n, su, sv] of [
      [30.4, -12.1, 40, 0.6, 0.6],
      [34, -12.3, 36, 3, 0.7],
      [31.1, -16, 34, 0.5, 2.6],
      [36.5, -18.3, 40, 5, 0.35],
      [36.3, -14.5, 26, 1.5, 2],
      [39.2, -13.9, 16, 0.4, 1],
    ])
      for (let i = 0; i < n; i++) G(px(u + R(-su, su)), py(v + R(-sv, sv)), R(12, 40), R(0.05, 0.12));
    for (let i = 0; i < 46; i++) {
      const x = R(20, 1000),
        yy = R(20, FHp - 20),
        k = R(1.5, 7);
      c.fillStyle = rnd() < 0.3 ? PATROLS[Math.floor(R(0, 6))][2] + 'aa' : `rgba(40,30,20,${R(0.12, 0.4)})`;
      for (let q = 0; q < 5; q++) {
        c.beginPath();
        c.arc(x + R(-k, k) * 2, yy + R(-k, k) * 2, k * R(0.15, 0.5), 0, 7);
        c.fill();
      }
    }
    for (const [u, v, rr] of [
      [35.6, -11.6, 9],
      [38.4, -16.2, 12],
      [32.1, -18.3, 10],
      [36.9, -15.7, 8],
    ]) {
      c.strokeStyle = 'rgba(70,40,18,.3)';
      c.lineWidth = 2.2;
      c.beginPath();
      c.arc(px(u), py(v), rr, 0.4, 5.9);
      c.stroke();
      G(px(u), py(v), rr * 1.8, 0.16, '70,40,18');
    }
    c.fillStyle = 'rgba(208,202,188,.34)';
    c.beginPath();
    c.roundRect(px(35.3), py(-12.6), 74, 48, 7);
    c.fill();
    c.strokeStyle = 'rgba(50,42,30,.35)';
    c.lineWidth = 1.3;
    c.stroke();
    c.beginPath();
    c.moveTo(px(36.2), py(-12.3));
    for (let k = 0; k < 13; k++) c.lineTo(px(36.2) + k * 15 + R(-4, 4), py(-12.3) - k * 9 + R(-9, 9));
    c.strokeStyle = 'rgba(30,24,16,.5)';
    c.lineWidth = 1.2;
    c.stroke();
    /* edges */ for (const [a, b, ww, hh] of [
      [0, 0, 1024, 34],
      [0, FHp - 34, 1024, 34],
      [0, 0, 34, FHp],
      [990, 0, 34, FHp],
    ]) {
      const v = ww > hh,
        q = v ? c.createLinearGradient(0, b ? FHp : 0, 0, b ? FHp - 34 : 34) : c.createLinearGradient(a ? 1024 : 0, 0, a ? 990 : 34, 0);
      q.addColorStop(0, 'rgba(26,20,12,.5)');
      q.addColorStop(1, 'rgba(26,20,12,0)');
      c.fillStyle = q;
      c.fillRect(a, b, ww, hh);
    }
    // worn paint: the line the patrols fall in on
    c.strokeStyle = '#d9a92e';
    c.lineWidth = 6;
    const L = [
      [35.1, -16.9],
      [35.1, -13.2],
      [38.7, -13.2],
      [38.7, -16.9],
    ];
    c.globalAlpha = 0.62;
    c.beginPath();
    L.forEach((p, i) => (i ? c.lineTo(px(p[0]), py(p[1])) : c.moveTo(px(p[0]), py(p[1]))));
    c.stroke();
    c.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 260; i++) {
      const k = Math.floor(R(0, 3)),
        t = rnd(),
        a = L[k],
        b = L[k + 1];
      c.globalAlpha = R(0.3, 1);
      c.beginPath();
      c.arc(px(a[0] + (b[0] - a[0]) * t) + R(-4, 4), py(a[1] + (b[1] - a[1]) * t) + R(-4, 4), R(0.6, 3.4), 0, 7);
      c.fill();
    }
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
    for (let i = 0; i < 130; i++) {
      const x = R(0, 1024),
        yy = R(0, FHp),
        a = R(-0.5, 0.5) + (rnd() < 0.4 ? PI / 2 : 0),
        l = R(5, 34);
      c.strokeStyle = rnd() < 0.55 ? `rgba(30,24,16,${R(0.1, 0.3)})` : `rgba(240,234,220,${R(0.1, 0.3)})`;
      c.lineWidth = R(0.6, 1.8);
      c.beginPath();
      c.moveTo(x, yy);
      c.quadraticCurveTo(x + cos(a) * l * 0.5 + R(-3, 3), yy + sin(a) * l * 0.5 + R(-3, 3), x + cos(a) * l, yy + sin(a) * l);
      c.stroke();
    }
    for (const [u, v, wu, wv, a, bl] of AO)
      if (a > 0) {
        const n = 9,
          B = bl * FX * 1.5;
        c.fillStyle = `rgba(16,11,6,${1 - (1 - a) ** (1.35 / n)})`;
        for (let k = 0; k < n; k++) {
          const e = B * (1 - ((2 * k) / (n - 1)) * 0.62);
          c.beginPath();
          c.roundRect(
            px(u - wu / 2) - e,
            py(v - wv / 2) - e,
            Math.max(2, wu * FX + e * 2),
            Math.max(2, wv * FX + e * 2),
            Math.max(1, e + 2),
          );
          c.fill();
        }
      }
    c.restore();
    // a strip for the walls: scuffs, hand marks, wet stains
    {
      const q = c.createLinearGradient(0, 855, 0, 862);
      q.addColorStop(0.08, 'rgba(24,20,14,.36)');
      q.addColorStop(0.3, 'rgba(24,20,14,.16)');
      q.addColorStop(0.68, 'rgba(24,20,14,0)');
      c.clearRect(0, 855, 1024, 7);
      c.fillStyle = q;
      c.fillRect(0, 855, 1024, 7);
    }
    const Y = 862,
      H = 160;
    c.save();
    c.beginPath();
    c.rect(0, Y, 1024, H);
    c.clip();
    const q = c.createLinearGradient(0, Y + H, 0, Y + H * 0.45);
    q.addColorStop(0, 'rgba(30,24,14,.5)');
    q.addColorStop(0.3, 'rgba(30,24,14,.2)');
    q.addColorStop(1, 'rgba(30,24,14,0)');
    c.fillStyle = q;
    c.fillRect(0, Y, 1024, H);
    for (let i = 0; i < 110; i++) {
      const x = R(0, 1000),
        yy = Y + H * (1 - R(0.02, 0.62) ** 1.5),
        l = R(3, 16) * (rnd() < 0.1 ? 3 : 1);
      c.strokeStyle = rnd() < 0.6 ? `rgba(28,24,20,${R(0.08, 0.34)})` : `rgba(206,212,200,${R(0.1, 0.3)})`;
      c.lineWidth = R(0.5, 1.3);
      c.beginPath();
      c.moveTo(x, yy);
      c.lineTo(x + l, yy + R(-5, 5));
      c.stroke();
    }
    for (let i = 0; i < 12; i++) {
      c.fillStyle = `rgba(216,210,192,${R(0.35, 0.7)})`;
      c.beginPath();
      const x = R(0, 1010),
        yy = Y + R(20, H - 14);
      for (let k = 0; k < 7; k++) c.lineTo(x + cos(k) * R(0.6, 2.6), yy + sin(k) * R(0.5, 2.2));
      c.fill();
    }
    for (let i = 0; i < 26; i++) G(R(0, 1024), Y + R(6, 70), R(14, 36), R(0.05, 0.12));
    c.restore();
  });
  const dirtM = new T.MeshStandardMaterial({
    map: dirt,
    transparent: true,
    depthWrite: false,
    roughness: 0.75,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  dec.grid([-1, -1, 1026, FHp + 2], 1, 1, (a, b) => [U0 + a * (U1 - U0), y + 0.0025, V1 - b * (V1 - V0)]);
  const strip = (u, v, ry, L, x0 = 0) => {
    const n = Math.ceil(L / 6.4),
      f = at(u, v, ry);
    for (let k = 0; k < n; k++) {
      const l = Math.min(6.4, L - k * 6.4),
        X = -L / 2 + k * 6.4 + l / 2;
      dec.put([x0, 862, Math.min(1024 - x0, (1024 * l) / 6.4), 160], f, l, 1.12, X, y + 0.03, 0.0125);
    }
  };
  strip(CU, VN, 0, U1 - U0 - 0.26);
  strip(CU, VS, PI, U1 - U0 - 0.26);
  strip(UE, CV, -PI / 2, V1 - V0 - 0.26);
  strip(UI, (V0 + D[0]) / 2 + 0.03, PI / 2, D[0] - V0 - 0.24, 60);
  strip(UI, (D[1] + V1) / 2, PI / 2, V1 - D[1] - 0.24, 300);
  // dark into the corners: walls, ceiling, beams
  {
    const e = 0.004,
      dk = (p, q, d, l) =>
        dec.grid([4, 855, 1016, 6], 1, 1, (a, b) => [
          p[0] + (q[0] - p[0]) * a + d[0] * l * (1 - b),
          p[1] + d[1] * l * (1 - b),
          p[2] + (q[2] - p[2]) * a + d[2] * l * (1 - b),
        ]),
      A = [UI + e, top - e, VN + e],
      B = [UE - e, top - e, VS - e],
      L = (u, yy, v) => [u, yy, v],
      dn = [0, -1, 0];
    dk(L(A[0], top, A[2]), L(B[0], top, A[2]), dn, 0.55);
    dk(L(B[0], top, B[2]), L(A[0], top, B[2]), dn, 0.55);
    dk(L(B[0], top, A[2]), L(B[0], top, B[2]), dn, 0.55);
    dk(L(A[0], top, B[2]), L(A[0], top, A[2]), dn, 0.38);
    dk(L(B[0], A[1], VN), L(A[0], A[1], VN), [0, 0, 1], 0.7);
    dk(L(A[0], A[1], VS), L(B[0], A[1], VS), [0, 0, -1], 0.7);
    dk(L(UI, A[1], A[2]), L(UI, A[1], B[2]), [1, 0, 0], 0.7);
    dk(L(UE, A[1], B[2]), L(UE, A[1], A[2]), [-1, 0, 0], 0.7);
    for (const u of [33.7, 38.25]) dk(L(u, A[1], VN), L(u, A[1], VS), [1, 0, 0], 0.4);
    for (const u of [34, 37.95]) void u;
    for (const u of [33.7, 37.95]) dk(L(u, A[1], VS), L(u, A[1], VN), [-1, 0, 0], 0.4);
    for (const u of [34]) dk(L(u, A[1], VN), L(u, A[1], VS), [1, 0, 0], 0.4);
    const up = (x, z, d) => {
      const f = d[0] ? 1 : 0;
      void f;
      dec.grid([4, 855, 1016, 6], 1, 1, (a, b) => [
        x + d[0] * 0.45 * (1 - b),
        y + (d[3] > 0 ? a : 1 - a) * (top - y),
        z + d[2] * 0.45 * (1 - b),
      ]);
    };
    up(UI, A[2], [1, 0, 0, 1]);
    up(UE, A[2], [-1, 0, 0, -1]);
    up(A[0], VN, [0, 0, 1, -1]);
    up(B[0], VN, [0, 0, 1, 1]);
    up(UE, B[2], [-1, 0, 0, 1]);
    up(UI, B[2], [1, 0, 0, -1]);
    up(B[0], VS, [0, 0, -1, -1]);
    up(A[0], VS, [0, 0, -1, 1]);
  }
  // ---- more that lies about: broom and bin, notice board outside
  {
    const u = 33.12,
      v = VS - 0.24;
    s.surface('plastic')
      .lathe(
        '#3f5f6e',
        [
          [0, 0],
          [0.12, 0],
          [0.155, 0.36],
          [0.165, 0.365],
          [0.16, 0.38],
          [0.15, 0.37],
          [0.117, 0.012],
          [0, 0.012],
        ],
        u - 0.35,
        y,
        v,
        { seg: low ? 14 : 36 },
      )
      .surface();
    for (let k = 0; k < 4; k++)
      s.ball('#efe9d8', u - 0.38 + 0.05 * (k % 2), y + 0.29 + 0.03 * k, v - 0.04 + 0.05 * (k > 1), [0.045, 0.035, 0.04], 7, k);
    s.surface('timber')
      .bar('#c39a63', [u + 0.05, y + 0.07, v - 0.02], [u + 0.1, 1.17, VS - 0.03], 0.0125, 10)
      .surface('plastic')
      .rbox('#b0392c', u + 0.05, y + 0.055, v - 0.02, 0.32, 0.045, 0.055, 0.015);
    for (let k = 0; k < (low ? 10 : 44); k++)
      s.bar(
        '#d8c27a',
        [u - 0.09 + (k % 22) * 0.0133, y + 0.06, v - 0.035 + (k > 21) * 0.025],
        [u - 0.1 + (k % 22) * 0.0142, y + 0.002, v - 0.045 + (k > 21) * 0.04],
        0.0028,
        4,
      );
    s.surface();
    K.box(u - 0.52, u + 0.24, VS - 0.4, V1, 0, 0.5);
    ao(u - 0.35, v, 0.26, 0.26, 0.5, 0.05);
  }
  // red stools, a clock, the words over the photos
  {
    const st = new Den(),
      c = '#c23a2e';
    st.surface('plastic').rbox(c, 0, 0.425, 0, 0.27, 0.025, 0.27, 0.011).rbox(c, 0, 0.385, 0, 0.285, 0.042, 0.285, 0.014);
    for (const a of [-1, 1])
      for (const b of [-1, 1]) st.bar(c, [a * 0.165, 0, b * 0.165], [a * 0.125, 0.39, b * 0.125], 0.017, low ? 5 : 12, 0.021);
    for (const a of [-1, 1]) st.box('#a93126', a * 0.15, 0.17, 0, 0.012, 0.03, 0.29).box('#a93126', 0, 0.17, a * 0.15, 0.29, 0.03, 0.012);
    st.surface();
    for (let k = 0; k < 4; k++) s.copy(st, 38.66 + 0.004 * k, y + k * 0.075, -12.72, 0.05 * sin(k * 3));
    K.box(38.48, 38.84, -12.9, -12.28, 0, CH);
    ao(38.66, -12.72, 0.3, 0.3, 0.5, 0.07);
    s.copy(st, 37.05, y, -17.3, 0.5);
    K.disc(37.05, -17.3, 0.17, 0, 0.45);
    K.seat(37.05, y, -17.3, PI, { height: 0.41, name: 'Stool' });
    ao(37.05, -17.3, 0.26, 0.26, 0.4, 0.07);
  }
  {
    const X = UI + 0.012,
      cy = 2.86,
      v = -12.1;
    s.surface('plastic')
      .cyl('#2b3338', X + 0.012, cy - 0.02, v, 0.165, 0.04, 0.165, low ? 20 : 56, 0, 0, -PI / 2)
      .cyl('#f7f5ec', X + 0.0135, cy - 0.021, v, 0.148, 0.042, 0.148, low ? 20 : 56, 0, 0, -PI / 2);
    for (let k = 0; k < 12; k++) {
      const a = (k * PI) / 6;
      s.box('#23282a', X + 0.036, cy + cos(a) * 0.125 - 0.011, v - sin(a) * 0.125, 0.002, 0.022, k % 3 ? 0.005 : 0.01, 0, -a, 0, 0);
    }
    s.surface();
    const H2 = [
      [0.08, 0.011],
      [0.115, 0.007],
    ].map(([l, wd], i) => {
      const q = piece(new Den().box('#1c2225', 0, -0.012, 0, 0.002, l, wd, 0, 0, 0, 0), M.semi, X + 0.0385 + i * 0.003, cy, v);
      q.userData.live = true;
      return q;
    });
    ctx.update(() => {
      if (!seen()) return;
      const n = globalThis.__leme?.S?.min ?? 0;
      H2[0].rotation.set(-(n / 720) * 2 * PI, K.H(0), 0, 'YXZ');
      H2[1].rotation.set(-(n / 60) * 2 * PI, K.H(0), 0, 'YXZ');
    });
  }
  {
    const bt = canvas(1024, 144, (c) => {
        c.fillStyle = '#22443a';
        c.fillRect(0, 0, 1024, 144);
        c.strokeStyle = '#e8d49a';
        c.lineWidth = 5;
        c.strokeRect(12, 12, 1000, 120);
        txt(c, 'BE PREPARED', 350, 76, 84, '#f3e3b0', 'center', 800);
        txt(c, '准备', 850, 76, 84, '#f3e3b0', 'center', 800);
      }),
      q = quads(),
      f = at(UE - 0.012, -13.85, -PI / 2),
      W0 = 3.1;
    q.grid(
      [0, 0, 1024, 1024],
      low ? 12 : 40,
      4,
      (a, b) =>
        f(
          (a - 0.5) * W0,
          2.66 + b * 0.43 - 0.05 * sin(a * PI) - 0.012 * sin(a * PI * 6) * (1 - b),
          0.012 + 0.012 * (1 + sin(a * 26 + b)) * (1.3 - b),
        ),
      true,
    );
    const bm = add(q.geo(), paperM(bt, 0.85));
    void bm;
    for (const e of [-1, 1]) {
      const p = f(e * (W0 / 2 + 0.1), 3.13, 0.014),
        p2 = f((e * W0) / 2, 3.085, 0.022);
      m.cyl('#8b8f8c', p[0], p[1] - 0.006, p[2], 0.008, 0.03, 0.008, 10, 0, 0, PI / 2);
      rp.line(I4, [p, p2], 0.004, WHITE, { per: 4, s: 5 });
    }
  }
  {
    const f = at(U0 - 0.0725, -15.7, -PI / 2),
      P = new Den();
    P.surface('fabric').box('#3f5c4a', 0, 1.1, 0.008, 1.7, 0.95, 0.014).surface('metal');
    for (const e of [-1, 1])
      P.box('#a9b0af', e * 0.86, 1.08, 0.014, 0.03, 0.99, 0.028).box('#a9b0af', 0, e > 0 ? 2.045 : 1.075, 0.014, 1.75, 0.03, 0.0275);
    P.surface();
    s.copy(P, U0 - 0.0725, 0, -15.7, -PI / 2);
    O1.put([380, 560, 320, 464], f, 0.5, 0.725, -0.5, 1.2, 0.017);
    [
      [1, 0.02, 1.62],
      [2, 0.36, 1.6],
      [5, 0.65, 1.63],
      [4, 0.1, 1.2],
      [0, 0.5, 1.19],
    ].forEach(([k, x, yy]) => O1.put([704 + (k % 2) * 160, 563 + Math.floor(k / 2) * 154, 150, 146], f, 0.29, 0.29, x, yy, 0.0172));
  }
  K.put(skin, skinM, g);
  K.put(roof, roofM, g);
  K.put(w, M.wall, g);
  K.put(s, M.semi, g, false);
  K.put(m, M.metal, g, false);
  K.put(lightB, litM, g, false).receiveShadow = false;
  K.put(pane, paneM, g, false);
  add(rp.geo(), ropeM);
  {
    const c = document.createElement('canvas'),
      n = art1.image.width;
    c.width = n * 2;
    c.height = n;
    const q = c.getContext('2d');
    q.drawImage(art1.image, 0, 0);
    q.drawImage(art2.image, n, 0);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = low ? 4 : 8;
    const both = (a, b) => {
      const o = a.P.length / 3;
      a.T = [...a.T.map((v, i) => (i % 2 ? v : v / 2)), ...b.T.map((v, i) => (i % 2 ? v : 0.5 + v / 2))];
      a.P = a.P.concat(b.P);
      a.N = a.N.concat(b.N);
      a.I = a.I.concat(b.I.map((i) => i + o));
      return a.geo();
    };
    add(both(A1, A2), paperM(t, 0.66));
    if (!low) {
      const om = paperM(t);
      om.emissiveMap = t;
      om.emissive = new T.Color('#fff');
      om.emissiveIntensity = 0;
      night.push(om);
      add(both(O1, O2), om);
    }
  }
  add(dec.geo(), dirtM, { renderOrder: 1 });
  K.put(gl, K.mats.glass, g, false);

  // ================= solids, door
  K.rect(29.6, U1, V0, V1, y, { ceil: top, name: 'Scouts den' });
  for (const [a, c] of [
    [
      [U0, V0 + 0.02],
      [U1, V0 + 0.02],
    ],
    [
      [U1 - 0.02, V0],
      [U1 - 0.02, V1],
    ],
    [
      [U1, V1 - 0.02],
      [U0, V1 - 0.02],
    ],
    [
      [U0, V0],
      [U0, D[0]],
    ],
    [
      [U0, D[1]],
      [U0, V1],
    ],
  ])
    K.wall(a, c, a[0] === c[0] && a[0] === U0 ? 0.16 : 0.22, 0, 3.6);
  K.solid(
    [
      [U0 - 0.07, D[0]],
      [U0 + 0.07, D[0]],
      [U0 + 0.07, D[1]],
      [U0 - 0.07, D[1]],
    ],
    2.2,
    3.6,
  );
  {
    const leaf = (e) => {
        const b = new Den(),
          W0 = 0.838,
          c = '#7a2327',
          z = (e * W0) / 2;
        b.surface('metal').box(c, 0, 0, z, 0.042, 2.13, W0 - 0.006, 0, 0, 0, 0.003);
        for (const x of [-1, 1]) {
          b.box('#651b1f', x * 0.0225, 0.18, z, 0.004, 0.5, W0 - 0.24, 0, 0, 0, 0.0015);
          for (let k = 0; k < 8; k++) b.box('#8c3236', x * 0.026, 0.215 + k * 0.055, z, 0.01, 0.034, W0 - 0.28, 0, 0, x * 0.5, 0.001);
          b.box('#7f8a86', x * 0.0215, 0.02, z, 0.003, 0.13, W0 - 0.05, 0, 0, 0, 0.001).box(
            '#c3c9c6',
            x * 0.028,
            1.0,
            e * (W0 - 0.09),
            0.012,
            0.24,
            0.05,
            0,
            0,
            0,
            0.002,
          );
          b.tube(
            '#d4d8d6',
            [
              [x * 0.034, 1.05, e * (W0 - 0.09)],
              [x * 0.066, 1.055, e * (W0 - 0.09)],
              [x * 0.066, 1.185, e * (W0 - 0.09)],
              [x * 0.034, 1.19, e * (W0 - 0.09)],
            ],
            0.007,
            { seg: 8 },
          );
        }
        b.box('#1f2b2b', 0, 1.42, e * W0 * 0.52, 0.047, 0.42, 0.15, 0, 0, 0, 0.002).surface();
        for (const yy of [0.25, 1.05, 1.85]) b.cyl('#9aa09c', 0.018, yy, 0, 0.011, 0.1, 0.011, 10);
        return b;
      },
      X = UI + 0.03,
      H2 = [];
    for (const [e, v] of [
      [1, D[0]],
      [-1, D[1]],
    ]) {
      const q = piece(leaf(e), M.semi, X, y + 0.012, v + e * 0.004),
        sol = K.solid(
          [
            [X - 0.03, v],
            [X + 0.03, v],
            [X + 0.03, v + e * 0.84],
            [X - 0.03, v + e * 0.84],
          ],
          0,
          2.15,
          false,
        );
      H2.push([
        ctx.hinge({
          mesh: q,
          axis: 'y',
          min: e > 0 ? 0 : -3.0,
          max: e > 0 ? 3.0 : 0,
          value: e * 3.0,
          mass: 16,
          solid: sol,
          name: 'Den door',
        }),
        e,
      ]);
    }
    let t0 = 0;
    ctx.update((dt) => {
      if ((t0 += dt) < 0.4) return;
      t0 = 0;
      const k = K.squad?.kids;
      if (!k || !k.length || !seen()) return;
      if (
        H2.some(([h, e]) => Math.abs(h.value - e * 3) > 0.9) &&
        k.some((f) => {
          const o = f.f ?? f;
          return o.x !== undefined && Math.hypot(o.x - K.W(U0, -12.1)[0], o.z - K.W(U0, -12.1)[1]) < 1.6;
        })
      )
        for (const [h, e] of H2) h.move?.(e * 3);
    });
  }

  // with the back to a wall the camera stays in the room, except through the open door
  {
    const was = ctx.look,
      p = V(),
      m0 = 0.14;
    ctx.look = (cam, dt, me) => {
      was?.(cam, dt, me);
      if (!seen()) return;
      const P = globalThis.__leme?.P;
      if (!P || P.y > 2) return;
      const l = (x, z) => {
          const a = x - X0;
          return [a * CA - z * SA, a * SA + z * CA];
        },
        [pu, pv] = l(P.x, P.z),
        [cu, cv] = l(cam.position.x, cam.position.z);
      if (!K.scoutroom.inside(pu, pv, P.y) || pu < UI + 0.1) return;
      let k = 1;
      if (cu < UI + m0) {
        const f = (pu - UI) / (pu - cu || 1),
          v = pv + (cv - pv) * f;
        if (v < D[0] + 0.1 || v > D[1] - 0.1) k = Math.min(k, (pu - UI - m0) / (pu - cu));
      } else if (cu > UE - m0) k = Math.min(k, (UE - m0 - pu) / (cu - pu));
      if (cu > UI && cv < VN + m0) k = Math.min(k, (pv - VN - m0) / (pv - cv));
      else if (cu > UI && cv > VS - m0) k = Math.min(k, (VS - m0 - pv) / (cv - pv));
      if (k >= 1) return;
      k = Math.max(0.05, k);
      p.set(P.x, P.y + 1.5, P.z);
      cam.position.lerpVectors(p, cam.position.clone(), k);
      if (me && k < 0.9) me.visible = false;
    };
  }

  // ================= things to do
  // tie a knot: the rope runs along its true line; at every crossing one says over or under
  {
    const [kx, ky] = kc(5),
      mx = at4(...kf(kx, ky + 0.01, 0.08), PI / 2, 0, 0, KR),
      hold = new T.Group();
    g.add(hold);
    let mesh = null,
      still = null;
    const DO = {
      reef: {
        name: 'Reef knot',
        base: [REEF_A, WHITE],
        line: flipX(REEF_A),
        col: BLUE,
        good: [0, 1, 0, 1, 0],
        ask: [
          'Blue comes in at the end of the white loop.',
          'Now it meets the upper white leg.',
          'Round both white legs.',
          'Back, across the lower white leg.',
          'Out again, beside itself.',
        ],
        ok: 'It lies flat. Good for a bandage or a bundle.',
        no: 'A granny knot. It will slip in the rain.',
      },
      bow: {
        name: 'Bowline',
        base: null,
        line: BOW,
        col: WHITE,
        good: [0, 1, 0],
        ask: ['The rabbit comes up the hole. Past the front of it?', 'Round the tree.', 'And down the same hole.'],
        ok: 'It holds a man and never jams.',
        no: 'It comes apart in your hands.',
      },
      bend: {
        name: 'Sheet bend',
        base: [BEND_A, ORANGE],
        line: BEND_B,
        col: WHITE,
        good: [0, 1, 0, 0],
        ask: [
          'White comes to the top of the orange loop.',
          'Out through the loop, to the side.',
          'Round both orange legs.',
          'Last one. Where white meets white.',
        ],
        ok: 'Two ropes, one rope.',
        no: 'Pull once and you have two ropes again.',
      },
    };
    const wipe = () => {
        for (const q of [mesh, still])
          if (q) {
            q.removeFromParent();
            q.geometry.dispose();
          }
        mesh = still = null;
      },
      make = (p, c) => {
        const r = new Rope();
        r.line(mx, p, KR, c, { tip: c === WHITE ? RED : WHITE, per: low ? 3 : 6 });
        const q = new T.Mesh(K.far(r.geo()), ropeM);
        q.receiveShadow = true;
        q.userData.n = (p.length - 1) * (low ? 3 : 6);
        q.userData.s = low ? 5 : 10;
        hold.add(q);
        return q;
      };
    {
      still = make(REEF_A, WHITE);
      mesh = make(flipX(REEF_A), BLUE);
      hold.visible = false;
    }
    const tie = async (api) => {
      const id = await api.ask('Practice corner', 'Your turn. Which one?', [
        ['Reef knot', 'reef'],
        ['Bowline', 'bow'],
        ['Sheet bend', 'bend'],
        ['Not now', null],
      ]);
      if (!id) return;
      const d = DO[id],
        line = d.line.map((p) => [...p]),
        marks = [...new Set(line.map((p) => p[3]).filter(Boolean))].sort((a, b) => a - b),
        first = marks.map((k) => line.findIndex((p) => p[3] === k)),
        good = d.good.map(Boolean);
      let at5 = 0,
        shown = 0,
        goal = 0,
        over = false,
        right = 0,
        wait = 0,
        wait2 = 0;
      hold.visible = true;
      wipe();
      if (d.base) still = make(...d.base);
      mesh = make(line, d.col);
      const lens = line.map((_, i) => {
        const c = new T.CatmullRomCurve3(
            line.map((p) => V(p[0], p[1], p[2])),
            false,
            'centripetal',
          ),
          L = c.getLengths(400),
          t = (i / (line.length - 1)) * 400;
        return L[Math.round(t)] / L[400];
      });
      const next = () => {
        goal = at5 < marks.length ? lens[Math.max(0, first[at5] - 1)] : 1;
      };
      next();
      const eye = kf(kx, ky - 0.01, 1.06),
        look = kf(kx, ky - 0.03, 0.03),
        W = (p) => K.at(p[0], p[1], p[2]);
      let bO, bU, KK;
      const say = () => {
          if (at5 < marks.length) {
            KK.f.how(d.ask[at5] ?? 'Next crossing.');
            KK.f.progress(at5 / marks.length, `Crossing ${at5 + 1} of ${marks.length}`);
          }
        },
        pick = (up) => {
          if (over || shown < goal - 0.01) return;
          const ok = good[at5] === up;
          right += ok ? 1 : 0;
          KK.sfx(ok ? 'tick' : 'note');
          if (!ok) {
            for (const p of line) if (p[3] === marks[at5]) p[2] = p[4];
            const old = mesh;
            mesh = make(line, d.col);
            old.removeFromParent();
            old.geometry.dispose();
          }
          at5++;
          next();
          if (at5 < marks.length) say();
          else {
            KK.f.progress(1, 'Pull it tight');
            KK.f.how('Pull.');
            over = true;
          }
        };
      await closeup(ctx, api, {
        title: d.name,
        how: 'Same as on the board. Over, or under?',
        eye: W(eye),
        at: W(look),
        fov: 44,
        tall: { eye: W(kf(kx, ky - 0.02, 1.25)), at: W(kf(kx, ky - 0.09, 0.03)), fov: 48 },
        foot: (k) => [
          (bO = k.ui.button('Over', { kind: 'main', on: () => pick(true) })),
          (bU = k.ui.button('Under', { kind: 'main', on: () => pick(false) })),
        ],
        begin: (k) => {
          KK = k;
          say();
        },
        key: (code, down) => {
          if (!down) return false;
          if (code === 'ArrowUp' || code === 'KeyO') {
            pick(true);
            return true;
          }
          if (code === 'ArrowDown' || code === 'KeyU') {
            pick(false);
            return true;
          }
          return false;
        },
        tick: (dt, k) => {
          shown = Math.min(goal, shown + dt * (over ? 0.7 : 0.42));
          const n = mesh.userData.n,
            rings = Math.max(1, Math.floor(shown * n));
          mesh.geometry.setDrawRange(0, shown >= 1 ? Infinity : rings * mesh.userData.s * 6);
          if (bO) bO.disabled = bU.disabled = over || shown < goal - 0.01;
          if (over && shown >= 1 && innerHeight < 500) {
            const q = Math.min(1, (wait2 += dt) * 2),
              d = 0.16 * q * q * (3 - 2 * q);
            k.eyeNow = W([eye[0] + d * 2.9, eye[1] - d, eye[2]]);
            k.atNow = W([look[0], look[1] - d, look[2]]);
          }
          if (over && shown >= 1 && !k.over && (wait += dt) > 0.7) {
            const sc = right / marks.length;
            if (sc === 1) {
              api.fx({ sanity: 4 });
              api.flag('dhsKnots', (api.flag('dhsKnots') ?? 0) + 1);
            }
            api.pass(5);
            k.result(sc, [d.no, d.no, 'Nearly. One crossing is wrong.', d.ok]);
          }
        },
        end: () => {
          if (mesh) mesh.geometry.setDrawRange(0, Infinity);
          if (!over) {
            wipe();
            hold.visible = false;
          }
        },
      });
    };
    K.spot({ id: 'dhs-knot', at: [UI + 0.75, y, KB - 0.45], r: 1.25, text: 'Tie a knot', act: tie });
  }
  // look along the photos
  K.spot({
    id: 'dhs-photos',
    at: [41.62, y, -14.75],
    r: 0.95,
    text: 'Look at the photos',
    act: async (api) => {
      let i = 0;
      const eye = () => K.at(UE - (PH[i][6] > 0.5 ? 0.86 : 0.62) * (innerHeight > innerWidth ? 2.15 : 1), PH[i][5], PH[i][4]),
        aim = () => K.at(UE, PH[i][5] - 0.02, PH[i][4]),
        e = V(...eye()),
        a = V(...aim());
      await closeup(ctx, api, {
        title: 'Photos',
        how: PH[0][7],
        eye: eye(),
        at: aim(),
        fov: 48,
        foot: (k) => [
          k.ui.button('Next', {
            kind: 'main',
            on: () => {
              i = (i + 1) % PH.length;
              k.f.how(PH[i][7]);
              k.sfx('tick');
            },
          }),
        ],
        tick: (dt, k) => {
          const s0 = 1 - Math.exp(-dt * 5);
          e.lerp(V(...eye()), s0);
          a.lerp(V(...aim()), s0);
          k.eyeNow = [e.x, e.y, e.z];
          k.atNow = [a.x, a.y, a.z];
        },
      });
      if (!api.flag('dhsPhotos')) {
        api.flag('dhsPhotos', 1);
        api.fx({ sanity: 4 });
      }
    },
  });
  // check the kit
  K.spot({
    id: 'dhs-kit',
    at: [TU + 1.15, y, TV + 0.12],
    r: 1.1,
    text: 'Inspect the patrol box',
    act: async (api) => {
      const p = PATROLS[Math.floor(Math.random() * 6)][0],
        bad = Math.random() < 0.8 ? Math.floor(Math.random() * 6) : -1;
      kitAll.visible = false;
      kitN.forEach((q, i) => {
        q.visible = i !== bad;
      });
      const W = (x, yy, z) => K.at(x, yy, z);
      let done = false;
      const pick = (v, k) => {
        if (done) return;
        done = true;
        const ok = v === bad;
        api.pass(5);
        if (ok) api.fx({ sanity: 3 });
        k.sfx(ok ? 'good' : 'bad');
        k.result(ok ? 1 : 0.2, [
          bad < 0
            ? 'It was all there. Look twice, shout once.'
            : `The ${KIT[bad].toLowerCase()} was missing. ${p} noticed that you did not.`,
          '',
          '',
          bad < 0 ? `${p}: complete. As it should be.` : `${KIT[bad]} missing. ${p} is already running to find it.`,
        ]);
      };
      await closeup(ctx, api, {
        title: `${p} patrol box`,
        how: 'Six things belong in here. What is missing?',
        eye: W(TU + 0.5, 1.62, TV + 0.12),
        at: W(TU - 0.02, 0.8, TV + 0.12),
        fov: 40,
        tall: { eye: W(TU + 0.62, 2.12, TV + 0.12), at: W(TU + 0.08, 0.72, TV + 0.12), fov: 50 },
        foot: (k) => [
          ...KIT.map((n, i) => k.ui.button(n, { kind: 'plain', on: () => pick(i, k) })),
          k.ui.button('All here', { kind: 'main', on: () => pick(-1, k) }),
        ],
      });
      kitN.forEach((q) => {
        q.visible = false;
      });
      kitAll.visible = true;
    },
  });
  ctx.placeName?.('dhsScouts', 'Scouts den');
  ctx.place('dhsScouts', ...K.at(28.6, 0.035, -12.1), K.H(PI / 2));
}
