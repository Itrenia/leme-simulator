// Helpers of the classrooms module: fast boxes, local frames, picture atlas, moving boxes, soft contact shadows, slides and whiteboards.
import * as T from '../../engine/three.module.min.js';
import { Build, LOW } from '../../engine/kit.js';
const cache = new Map(),
  col = (c) => cache.get(c) ?? cache.set(c, new T.Color(c)).get(c);
let sd = 11;
export const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
const ID = new T.Matrix4();

/** A Build with quick boxes. bx: bottom at y. ao darkens the lower edge. */
export class Fast extends Build {
  /** Bottom at y. ao darkens the lower edge. Bevels on desktop. skip: faces left out are drawn after all, they cost nothing now. */
  bx(color, x, y, z, w, h, d, ry = 0, ao = 1) {
    this.box(color, x, y, z, w, h, d, ry);
    if (ao < 1)
      for (let i = this.vn - 24, c = y + h / 2; i < this.vn; i++) {
        const o = i * 12;
        if (this.vb[o + 1] < c) {
          this.vb[o + 6] *= ao;
          this.vb[o + 7] *= ao;
          this.vb[o + 8] *= ao;
        }
      }
    return this;
  }
  /** Four corners round the edge, facing the side of n. */
  quad(color, a, b, c, d, n, ks = [1, 1, 1, 1]) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]],
      k = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
      f = k[0] * n[0] + k[1] * n[1] + k[2] * n[2] >= 0,
      l = Math.hypot(...k) || 1,
      m = k.map((q) => (f ? q : -q) / l),
      up = Math.abs(m[1]) > 0.7,
      sx = Math.abs(m[0]) > Math.abs(m[2]);
    this.room(4, 6);
    this.begin(color, ID, this.kind || (up ? 2 : 1));
    [a, b, c, d].forEach((p, i) => {
      this.cr = col(color).r * ks[i];
      this.cg = col(color).g * ks[i];
      this.cb = col(color).b * ks[i];
      this.put(...p, ...m, up || !sx ? p[0] : p[2], up ? p[2] : p[1]);
    });
    if (f) {
      this.tri3(0, 1, 2);
      this.tri3(0, 2, 3);
    } else {
      this.tri3(0, 2, 1);
      this.tri3(0, 3, 2);
    }
    return this.end();
  }
  flat(color, poly, y, up = 1) {
    for (let i = 1; i < poly.length - 1; i++) {
      const [a, b, c] = [poly[0], poly[i], poly[i + 1]].map((p) => [p[0], y, p[1]]);
      this.quad(color, a, b, c, c, [0, up, 0]);
    }
    return this;
  }
}
/** A local frame on the floor: u along (dx, dz), v to its right hand side (south when u runs east). Angles: 0 = towards +u, PI/2 = towards +v. */
export class Frame {
  constructor(ox, oz, dx, dz, y = 0) {
    const l = Math.hypot(dx, dz);
    this.o = [ox, oz];
    this.e = [dx / l, dz / l];
    this.y = y;
    this.ry = Math.atan2(-dz, dx);
  }
  p(u, v) {
    const [a, b] = this.e;
    return [this.o[0] + a * u - b * v, this.o[1] + b * u + a * v];
  }
  p3(u, y, v) {
    const q = this.p(u, v);
    return [q[0], this.y + y, q[1]];
  }
  uv(x, z) {
    const [a, b] = this.e,
      dx = x - this.o[0],
      dz = z - this.o[1];
    return [a * dx + b * dz, -b * dx + a * dz];
  }
  h(a) {
    const [x, z] = this.e,
      c = Math.cos(a),
      s = Math.sin(a);
    return Math.atan2(x * c - z * s, z * c + x * s);
  }
  bx(B, color, u, y, v, w, h, d, r = 0, ao = 1, skip = 0) {
    const q = this.p(u, v);
    B.bx(color, q[0], this.y + y, q[1], w, h, d, this.ry + r, ao, skip);
  }
  add(B, geo, color, u, y, v, r = 0, rx = 0, rz = 0, s = 1) {
    const q = this.p(u, v);
    B.add(geo, color, q[0], this.y + y, q[1], this.ry + r, rx, rz, s);
  }
  solid(ctx, u, v, w, d, y0 = 0, y1 = 1, cam = false, r = 0) {
    const q = this.p(u, v);
    return ctx.rbox(q[0], q[1], w, d, this.ry + r, this.y + y0, this.y + y1, cam);
  }
}
/** A wall from a to b (world x, z) with openings [from, to, head height] in metres along it. */
export function wall(ctx, B, a, b, y, h, t, color, open = [], solid = true) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]),
    e = [(b[0] - a[0]) / L, (b[1] - a[1]) / L],
    ry = Math.atan2(-e[1], e[0]),
    at = (s) => [a[0] + e[0] * s, a[1] + e[1] * s];
  let s = 0;
  const part = (s0, s1, y0, y1) => {
    if (s1 - s0 < 0.02) return;
    const m = at((s0 + s1) / 2);
    B.bx(color, m[0], y + y0, m[1], s1 - s0, y1 - y0, t, ry, y0 ? 1 : 0.82);
  };
  for (const [p, q, head] of [...open, [L, L, h]]) {
    part(s, p, 0, h);
    if (solid && p - s > 0.02) ctx.wall(...at(s), ...at(p), t, y, y + h);
    if (q > p) part(p, q, head, h);
    s = q;
  }
  return { at, L, ry, e };
}
/** Soft dark patches under furniture: one mesh, transparent at the rim. */
export class Shade {
  constructor() {
    this.p = [];
    this.c = [];
  }
  add(x, y, z, w, d, ry = 0, k = 0.42, soft = 0.22) {
    const cs = Math.cos(ry),
      sn = Math.sin(ry),
      X = [-w / 2 - soft, -w / 2 + soft * 0.6, w / 2 - soft * 0.6, w / 2 + soft],
      Z = [-d / 2 - soft, -d / 2 + soft * 0.6, d / 2 - soft * 0.6, d / 2 + soft],
      v = (i, j) => {
        this.p.push(x + X[i] * cs + Z[j] * sn, y, z - X[i] * sn + Z[j] * cs);
        this.c.push(0.03, 0.03, 0.04, i % 3 && j % 3 ? k : 0);
      };
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++)
        (i !== j && (i === 0 || i === 2) && (j === 0 || j === 2)
          ? [
              [i, j],
              [i, j + 1],
              [i + 1, j],
              [i + 1, j],
              [i, j + 1],
              [i + 1, j + 1],
            ]
          : [
              [i, j],
              [i, j + 1],
              [i + 1, j + 1],
              [i, j],
              [i + 1, j + 1],
              [i + 1, j],
            ]
        ).forEach((q) => v(...q));
  }
  mesh() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 4));
    const m = new T.Mesh(
      g,
      new T.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    );
    m.renderOrder = 1;
    return m;
  }
}
/** Boxes that move, all in one draw call. */
export class Movers {
  constructor(n = 24) {
    this.m = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ roughness: 0.7 }), n);
    this.m.frustumCulled = false;
    this.m.count = 0;
    this.d = new T.Object3D();
    this.d.rotation.order = 'YXZ';
  }
  add(color, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0) {
    const i = this.m.count++,
      o = {
        x,
        y,
        z,
        w,
        h,
        d,
        ry,
        rx,
        rz,
        on: true,
        set: (q = {}) => {
          Object.assign(o, q);
          const D = this.d;
          D.position.set(o.x, o.y, o.z);
          D.rotation.set(o.rx, o.ry, o.rz);
          D.scale.set(o.w, o.h, o.d).multiplyScalar(o.on ? 1 : 0.0001);
          D.updateMatrix();
          this.m.setMatrixAt(i, D.matrix);
          this.m.instanceMatrix.needsUpdate = true;
          return o;
        },
      };
    this.m.setColorAt(i, col(color));
    return o.set();
  }
}
export function instances(geo, mat, list, tint) {
  const m = new T.InstancedMesh(geo, mat, list.length),
    d = new T.Object3D();
  list.forEach((q, i) => {
    d.position.set(q[0], q[1], q[2]);
    d.rotation.y = q[3];
    d.updateMatrix();
    m.setMatrixAt(i, d.matrix);
    if (tint) m.setColorAt(i, col(tint(i)));
  });
  m.receiveShadow = true;
  m.computeBoundingSphere();
  return m;
}

/** Picture atlas on one canvas. */
export class Atlas {
  constructor(S = 1024) {
    this.S = S;
    this.c = document.createElement('canvas');
    this.c.width = this.c.height = S;
    this.g = this.c.getContext('2d');
    this.t = new T.CanvasTexture(this.c);
    this.t.colorSpace = T.SRGBColorSpace;
    this.t.anisotropy = 8;
    this.r = {};
    this.x = this.y = this.row = 0;
  }
  add(id, w, h, draw) {
    if (this.x + w > this.S) {
      this.x = 0;
      this.y += this.row + 3;
      this.row = 0;
    }
    if (this.y + h > this.S) console.error('classrooms: atlas is full at ' + id);
    this.r[id] = { x: this.x, y: this.y, w, h };
    this.x += w + 3;
    this.row = Math.max(this.row, h);
    this.draw(id, draw);
    return this;
  }
  draw(id, f) {
    const q = this.r[id],
      g = this.g;
    g.save();
    g.beginPath();
    g.rect(q.x, q.y, q.w, q.h);
    g.clip();
    g.translate(q.x, q.y);
    f(g, q.w, q.h);
    g.restore();
    this.t.needsUpdate = true;
  }
  uv(id) {
    const q = this.r[id],
      S = this.S,
      e = 0.5;
    return [(q.x + e) / S, 1 - (q.y + q.h - e) / S, (q.x + q.w - e) / S, 1 - (q.y + e) / S];
  }
}
/** Flat pictures from an atlas: one mesh. h = heading it faces, tilt 0 = upright, PI/2 = lying face up. */
export class Pics {
  constructor(atlas) {
    this.a = atlas;
    this.p = [];
    this.n = [];
    this.u = [];
  }
  add(id, x, y, z, w, h, hd, tilt = 0, roll = 0) {
    const sn = Math.sin(hd),
      cs = Math.cos(hd),
      ct = Math.cos(tilt),
      st = Math.sin(tilt);
    let R = [cs, 0, -sn],
      U = [-st * sn, ct, -st * cs];
    const N = [ct * sn, st, ct * cs];
    if (roll) {
      const c = Math.cos(roll),
        s = Math.sin(roll),
        r = R.map((q, i) => q * c + U[i] * s);
      U = U.map((q, i) => q * c - R[i] * s);
      R = r;
    }
    const [u0, v0, u1, v1] = this.a ? this.a.uv(id) : [0, 0, 1, 1],
      at = (a, b) => [x + (R[0] * a * w + U[0] * b * h) / 2, y + (R[1] * a * w + U[1] * b * h) / 2, z + (R[2] * a * w + U[2] * b * h) / 2],
      P = [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)],
      V = [
        [u0, v0],
        [u1, v0],
        [u1, v1],
        [u0, v1],
      ];
    for (const i of [0, 1, 2, 0, 2, 3]) {
      this.p.push(...P[i]);
      this.n.push(...N);
      this.u.push(...V[i]);
    }
    return this;
  }
  mesh(mat) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2));
    const m = new T.Mesh(g, mat);
    m.receiveShadow = true;
    return m;
  }
}

// ---------------------------------------------------------------- drawing
const HAND = '"Segoe Print","Bradley Hand","Chalkboard SE","Comic Sans MS","Comic Neue",Archivo,sans-serif',
  SANS = 'Archivo, Arial, sans-serif';
export function hand(g, s, x, y, px, color = '#1f2f6b', w = 600) {
  g.fillStyle = color;
  g.font = `${w} ${px}px ${HAND}`;
  g.textAlign = 'left';
  g.textBaseline = 'alphabetic';
  let q = x;
  for (const ch of s) {
    g.save();
    g.translate(q, y + (rn() - 0.5) * px * 0.12);
    g.rotate((rn() - 0.5) * 0.13);
    g.fillText(ch, 0, 0);
    g.restore();
    q += g.measureText(ch).width * 0.98;
  }
  return q;
}
export function txt(g, s, x, y, px, color = '#222', w = 700, al = 'left') {
  g.fillStyle = color;
  g.font = `${w} ${px}px ${SANS}`;
  g.textAlign = al;
  g.textBaseline = 'alphabetic';
  g.fillText(s, x, y);
}
export function sk(g, pts, color = '#1f2f6b', w = 2.4, close = false) {
  g.strokeStyle = color;
  g.lineWidth = w;
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  pts.forEach(([x, y], i) => {
    const a = x + (rn() - 0.5) * 2,
      b = y + (rn() - 0.5) * 2;
    i ? g.lineTo(a, b) : g.moveTo(a, b);
  });
  if (close) g.closePath();
  g.stroke();
}
const ln = (g, pts, color, w = 2, fill) => {
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  if (fill) {
    g.fillStyle = fill;
    g.closePath();
    g.fill();
  }
  if (color) {
    g.strokeStyle = color;
    g.lineWidth = w;
    g.stroke();
  }
};
const BL = '#22357e',
  RD = '#b8322c',
  GR = '#1d6b45',
  BK = '#24262a';
const base = (g, W, H) => {
  g.fillStyle = '#f6f7f5';
  g.fillRect(0, 0, W, H);
  g.globalAlpha = 0.05;
  for (let i = 0; i < 9; i++) {
    g.fillStyle = [BL, BK, RD][i % 3];
    g.beginPath();
    g.ellipse(rn() * W, rn() * H, 60 + rn() * 80, 9 + rn() * 14, rn() - 0.5, 0, 7);
    g.fill();
  }
  g.globalAlpha = 1;
};
export const BOARDS = {
  wiped: (g, W, H) => {
    base(g, W, H);
    g.globalAlpha = 0.09;
    for (let i = 0; i < 7; i++)
      sk(
        g,
        [
          [30 + i * 20, 40 + i * 20],
          [W - 60 - i * 9, 30 + i * 23],
        ],
        BL,
        13,
      );
    g.globalAlpha = 1;
  },
  maths: (g, W, H) => {
    base(g, W, H);
    hand(g, 'Find the eigenvalues of A', 14, 32, 21, BK);
    hand(g, 'A = [ 4  1 ; 2  3 ]', 18, 66, 22, BL);
    hand(g, 'det(A - xI) = (4-x)(3-x) - 2 = 0', 18, 98, 20, BL);
    hand(g, 'x² - 7x + 10 = 0', 18, 130, 21, BL);
    hand(g, 'x = 5 , 2', 18, 166, 25, RD);
    sk(
      g,
      [
        [14, 174],
        [140, 176],
      ],
      RD,
      3,
    );
    hand(g, 'why???', 170, 164, 18, GR);
    sk(
      g,
      [
        [345, 168],
        [345, 40],
      ],
      BK,
    );
    sk(
      g,
      [
        [318, 142],
        [490, 142],
      ],
      BK,
    );
    sk(
      g,
      Array.from({ length: 19 }, (_, i) => [345 + i * 7.6, 134 - i * i * 0.27]),
      RD,
      3,
    );
    sk(
      g,
      [
        [345, 142],
        [440, 60],
      ],
      BL,
      3,
    );
    hand(g, 'v1', 446, 60, 17, BL);
    hand(g, 'v2', 452, 28, 17, RD);
  },
  integral: (g, W, H) => {
    base(g, W, H);
    hand(g, 'Q3  ∫ x e^x dx', 16, 36, 25, BL);
    hand(g, 'u = x      dv = e^x dx', 30, 72, 20, BL);
    hand(g, 'du = dx    v = e^x', 30, 100, 20, BL);
    hand(g, '= x e^x - ∫ e^x dx', 30, 134, 22, BL);
    hand(g, '= e^x (x - 1) + C', 30, 172, 24, RD);
    hand(g, "don't forget the C", 320, 60, 17, GR);
    sk(
      g,
      [
        [400, 70],
        [340, 100],
        [276, 154],
      ],
      GR,
    );
    sk(
      g,
      [
        [270, 146],
        [274, 157],
        [286, 152],
      ],
      GR,
    );
    hand(g, '+C  +C  +C', 350, 180, 18, RD);
  },
  section: (g, W, H) => {
    base(g, W, H);
    hand(g, 'section A-A (not to scale, sorry)', 14, 26, 17, BK);
    sk(
      g,
      [
        [20, 168],
        [490, 168],
      ],
      BK,
      4,
    );
    for (let i = 0; i < 26; i++)
      sk(
        g,
        [
          [24 + i * 18, 170],
          [14 + i * 18, 184],
        ],
        BK,
        1.3,
      );
    for (const y of [128, 90, 52])
      sk(
        g,
        [
          [110, y],
          [340 + (128 - y) * 0.7, y],
        ],
        BK,
        4,
      );
    for (const x of [124, 210, 322])
      sk(
        g,
        [
          [x, 52],
          [x, 168],
        ],
        BK,
        2.5,
      );
    sk(
      g,
      [
        [96, 52],
        [250, 30],
        [410, 48],
      ],
      RD,
      3.5,
    );
    for (let i = 0; i < 4; i++)
      sk(
        g,
        [
          [46 + i * 3, 74 + i * 24],
          [80, 66 + i * 24],
          [104, 78 + i * 24],
        ],
        '#2f7fb8',
        2.2,
      );
    hand(g, 'breeze', 24, 62, 16, '#2f7fb8');
    hand(g, 'hot air out', 380, 26, 16, RD);
    sk(
      g,
      [
        [434, 168],
        [436, 120],
      ],
      GR,
      4,
    );
    g.strokeStyle = GR;
    g.lineWidth = 2.4;
    for (let i = 0; i < 5; i++) {
      g.beginPath();
      g.arc(422 + i * 8, 106 - (i % 2) * 14, 15, 0, 6);
      g.stroke();
    }
    hand(g, 'void?', 226, 118, 17, RD);
  },
  lunch: (g, W, H) => {
    base(g, W, H);
    hand(g, 'LUNCH 1.15 PM', 16, 34, 26, RD, 700);
    sk(
      g,
      [
        [14, 42],
        [226, 41],
      ],
      RD,
      3,
    );
    [
      ['chicken rice', 5],
      ['mala', 3],
      ['sandwich', 1],
      ['anything', 8],
    ].forEach(([s, n], i) => {
      hand(g, s, 20, 74 + i * 31, 21, BL);
      for (let k = 0; k < n; k++)
        k % 5 === 4
          ? sk(
              g,
              [
                [196 + (k - 4) * 11 - 6, 72 + i * 31],
                [200 + k * 11, 56 + i * 31],
              ],
              BK,
              2.6,
            )
          : sk(
              g,
              [
                [200 + k * 11, 56 + i * 31],
                [198 + k * 11, 74 + i * 31],
              ],
              BK,
              2.6,
            );
    });
    hand(g, '"anything" is not a stall', 312, 60, 14, GR);
    hand(g, 'DSBJ: leftover curry puffs', 312, 112, 14, RD);
    hand(g, 'level 2, near the lift', 312, 134, 14, RD);
    hand(g, 'gone already', 336, 170, 16, BK);
    sk(
      g,
      [
        [308, 126],
        [496, 104],
      ],
      BK,
      2,
    );
  },
  plan: (g, W, H) => {
    base(g, W, H);
    hand(g, 'DO NOT ERASE until Fri', 14, 28, 20, RD, 700);
    sk(
      g,
      [
        [12, 36],
        [250, 34],
      ],
      RD,
    );
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 3; j++) {
        g.fillStyle = BK;
        g.fillRect(40 + i * 52, 66 + j * 46, 7, 7);
      }
    sk(
      g,
      [
        [30, 58],
        [262, 58],
        [262, 172],
        [30, 172],
      ],
      BK,
      3.6,
      true,
    );
    sk(
      g,
      [
        [96, 58],
        [96, 118],
        [150, 118],
      ],
      BL,
      3,
    );
    sk(
      g,
      [
        [204, 172],
        [204, 132],
        [262, 132],
      ],
      BL,
      3,
    );
    g.strokeStyle = GR;
    g.lineWidth = 3;
    g.beginPath();
    g.ellipse(166, 114, 34, 22, 0.2, 0, 6.4);
    g.stroke();
    hand(g, 'court', 146, 120, 14, GR);
    hand(g, '1. site', 306, 70, 18, BL);
    hand(g, '2. concept', 306, 98, 18, BL);
    hand(g, '3. concept again', 306, 126, 18, BL);
    hand(g, '4. panic', 306, 154, 18, RD);
    sk(
      g,
      [
        [298, 60],
        [294, 156],
        [302, 148],
      ],
      BK,
      2,
    );
  },
  physics: (g, W, H) => {
    base(g, W, H);
    hand(g, 'Simply supported beam, P in the middle', 14, 28, 18, BK);
    sk(
      g,
      [
        [40, 84],
        [300, 84],
      ],
      BK,
      5,
    );
    sk(
      g,
      [
        [40, 88],
        [28, 108],
        [52, 108],
      ],
      BK,
      2.5,
      true,
    );
    g.strokeStyle = BK;
    g.beginPath();
    g.arc(300, 98, 10, 0, 7);
    g.stroke();
    sk(
      g,
      [
        [170, 40],
        [170, 78],
      ],
      RD,
      4,
    );
    sk(
      g,
      [
        [162, 68],
        [170, 80],
        [178, 68],
      ],
      RD,
      4,
    );
    hand(g, 'P', 182, 58, 20, RD);
    sk(
      g,
      [
        [40, 124],
        [170, 176],
        [300, 124],
      ],
      BL,
      3,
    );
    sk(
      g,
      [
        [40, 124],
        [300, 124],
      ],
      BK,
      1.5,
    );
    hand(g, 'M = PL / 4', 334, 80, 22, BL);
    hand(g, 'd = PL³ / 48EI', 334, 116, 21, BL);
    hand(g, 'L³ !! make it shorter', 330, 152, 16, RD);
  },
  week: (g, W, H) => {
    base(g, W, H);
    hand(g, 'who is sleeping this week', 14, 28, 19, BK);
    ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].forEach((d, i) => {
      hand(g, d, 130 + i * 72, 58, 17, BL);
    });
    ['team A', 'team B', 'us'].forEach((d, j) => {
      hand(g, d, 18, 92 + j * 34, 18, BK);
      for (let i = 0; i < 5; i++) {
        const no = (i * 2 + j) % 3 === 0 || (j === 2 && i > 0),
          x = 144 + i * 72,
          y = 84 + j * 34;
        no
          ? (sk(
              g,
              [
                [x - 8, y - 8],
                [x + 8, y + 8],
              ],
              RD,
              3,
            ),
            sk(
              g,
              [
                [x + 8, y - 8],
                [x - 8, y + 8],
              ],
              RD,
              3,
            ))
          : sk(
              g,
              [
                [x - 9, y],
                [x - 2, y + 8],
                [x + 10, y - 10],
              ],
              GR,
              3,
            );
      }
    });
    sk(
      g,
      [
        [120, 40],
        [120, 186],
      ],
      BK,
      1.5,
    );
    hand(g, 'studio wins again', 326, 188, 15, RD);
  },
  model: (g, W, H) => {
    base(g, W, H);
    const o = (x, y, z) => [150 + x * 40 - z * 34, 150 + x * 12 + z * 15 - y * 40];
    for (const [w, h, d, y] of [
      [3, 0.9, 2, 0],
      [2.3, 0.9, 1.5, 0.9],
      [3.2, 0.5, 1.2, 1.8],
    ]) {
      sk(g, [o(0, y, d), o(w, y, d), o(w, y + h, d), o(0, y + h, d)], BK, 2.6, true);
      sk(g, [o(w, y, d), o(w, y, 0), o(w, y + h, 0), o(w, y + h, d)], BK, 2.6);
      sk(g, [o(0, y + h, d), o(0, y + h, 0), o(w, y + h, 0)], BK, 2.6);
    }
    hand(g, 'option 14b', 330, 44, 20, BL);
    hand(g, 'option 14c is the', 330, 80, 17, BK);
    hand(g, 'same but rotated', 330, 102, 17, BK);
    hand(g, 'prof prefers 3', 330, 146, 19, RD);
  },
};
/** What the player may add to a board. */
export const ADD = {
  cat: (g) => {
    sk(
      g,
      [
        [400, 150],
        [396, 112],
        [404, 92],
        [414, 104],
        [430, 104],
        [440, 90],
        [448, 114],
        [446, 152],
      ],
      BK,
      3,
    );
    sk(
      g,
      [
        [446, 150],
        [470, 140],
        [474, 118],
      ],
      BK,
      3,
    );
    g.fillStyle = BK;
    for (const x of [414, 432]) {
      g.beginPath();
      g.arc(x, 118, 3, 0, 7);
      g.fill();
    }
    hand(g, 'meow', 440, 84, 13, BK);
  },
  stairs: (g) => {
    let p = [[312, 176]];
    for (let i = 0; i < 8; i++) p.push([312 + i * 18, 166 - i * 9], [330 + i * 18, 166 - i * 9]);
    sk(g, p, RD, 3.4);
    hand(g, 'just add stairs', 330, 86, 15, RD);
  },
  vote: (g) => {
    hand(g, '+1 kopi peng', 330, 186, 19, GR);
  },
};

// lecture slides, 1024 x 576
const IVORY = '#f3efe4',
  INK = '#26231f',
  HOT = '#c4532d',
  GREY = '#8b8578';
const frame = (g, W, H, n, title, dark) => {
  g.fillStyle = dark ? '#1f2321' : IVORY;
  g.fillRect(0, 0, W, H);
  txt(g, title, 56, 82, 42, dark ? '#f1ecdf' : INK, 800);
  g.fillStyle = HOT;
  g.fillRect(56, 100, 74, 6);
  txt(g, 'History, Theory and Culture 2', 56, H - 26, 17, GREY, 600);
  txt(g, `${n} / 142`, W - 56, H - 26, 17, GREY, 600, 'right');
};
export const SLIDES = [
  (g, W, H) => {
    g.fillStyle = '#20302b';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#e9a13b';
    g.beginPath();
    g.arc(800, 190, 92, 0, 7);
    g.fill();
    for (let i = 0; i < 7; i++) {
      const y = 470 - i * 46;
      ln(
        g,
        [
          [560 + i * 9, y],
          [1024, y - 20],
          [1024, y - 8],
          [560 + i * 9, y + 14],
        ],
        null,
        0,
        i % 2 ? '#d8d0bd' : '#efe8d6',
      );
      ln(
        g,
        [
          [600 + i * 9, y + 14],
          [1024, y - 6],
          [1024, y + 26],
          [600 + i * 9, y + 34],
        ],
        null,
        0,
        '#16201d',
      );
    }
    txt(g, 'Shade, breeze,', 56, 200, 62, '#f4efe2', 800);
    txt(g, 'concrete', 56, 266, 62, '#f4efe2', 800);
    txt(g, 'Building for the tropics, 1950 to 1980', 58, 316, 25, '#c9d2c4', 500);
    txt(g, 'Week 6. Please sit in front.', 58, 500, 22, '#e9a13b', 600);
  },
  (g, W, H) => {
    frame(g, W, H, 17, 'Doric, Ionic, Corinthian');
    [250, 512, 774].forEach((x, k) => {
      const w = 34 - k * 4;
      for (let i = 0; i < 7; i++)
        ln(
          g,
          [
            [x - w + (i * w) / 3, 460],
            [x - w * 0.84 + (i * w * 0.84) / 3, 226],
          ],
          INK,
          2.4,
        );
      ln(
        g,
        [
          [x - 72, 470],
          [x + 72, 470],
          [x + 72, 486],
          [x - 72, 486],
        ],
        INK,
        2.4,
        '#d9d0bc',
      );
      if (k)
        ln(
          g,
          [
            [x - 48, 460],
            [x + 48, 460],
            [x + 48, 470],
            [x - 48, 470],
          ],
          INK,
          2,
          '#e6dfcd',
        );
      if (k === 0)
        ln(
          g,
          [
            [x - 30, 226],
            [x - 52, 206],
            [x + 52, 206],
            [x + 30, 226],
          ],
          INK,
          2.4,
          '#d9d0bc',
        );
      if (k === 1)
        for (const s of [-1, 1])
          for (let r = 4; r < 20; r += 5) {
            g.beginPath();
            g.arc(x + s * 38, 214, r, 0, 7);
            g.strokeStyle = INK;
            g.stroke();
          }
      if (k === 2)
        for (let i = -3; i < 4; i++)
          for (let j = 0; j < 2; j++) {
            g.beginPath();
            g.ellipse(x + i * 11, 214 - j * 18, 6, 14, i * 0.16, 0, 7);
            g.fillStyle = '#d9d0bc';
            g.fill();
            g.strokeStyle = INK;
            g.stroke();
          }
      ln(
        g,
        [
          [x - 62, 170],
          [x + 62, 170],
          [x + 62, 190],
          [x - 62, 190],
        ],
        INK,
        2.4,
        '#d9d0bc',
      );
      txt(g, ['plain', 'scrolls', 'leaves'][k], x, 520, 24, HOT, 700, 'center');
    });
    ln(
      g,
      [
        [150, 168],
        [880, 168],
        [880, 142],
        [150, 142],
      ],
      INK,
      2.4,
      '#e6dfcd',
    );
  },
  (g, W, H) => {
    frame(g, W, H, 43, 'The shophouse, in section');
    const F = 470;
    ln(
      g,
      [
        [60, F],
        [970, F],
      ],
      INK,
      6,
    );
    for (const [x0, x1] of [
      [190, 420],
      [560, 780],
    ]) {
      ln(
        g,
        [
          [x0, F],
          [x0, 230],
          [x1, 230],
          [x1, F],
        ],
        INK,
        6,
      );
      ln(
        g,
        [
          [x0, 350],
          [x1, 350],
        ],
        INK,
        6,
      );
      ln(
        g,
        [
          [x0 - 30, 240],
          [(x0 + x1) / 2, 150],
          [x1 + 30, 240],
        ],
        HOT,
        8,
      );
    }
    ln(
      g,
      [
        [130, F],
        [130, 350],
        [190, 350],
      ],
      INK,
      6,
    );
    g.fillStyle = '#8fb7bd';
    g.globalAlpha = 0.45;
    g.fillRect(426, 160, 128, 306);
    g.globalAlpha = 1;
    for (let i = 0; i < 4; i++)
      ln(
        g,
        [
          [446 + i * 28, 140],
          [446 + i * 28, 420],
        ],
        '#3d7f8c',
        2,
      );
    txt(g, 'airwell', 490, 520, 22, '#3d7f8c', 700, 'center');
    txt(g, 'five-foot way', 140, 520, 22, HOT, 700, 'center');
    txt(g, 'shop below, home above', 672, 520, 22, INK, 600, 'center');
    for (const [x, s] of [
      [156, 1],
      [300, 1],
      [650, 1.05],
    ]) {
      g.fillStyle = INK;
      g.beginPath();
      g.arc(x, F - 70 * s, 9, 0, 7);
      g.fill();
      g.fillRect(x - 7, F - 60 * s, 14, 60 * s);
    }
  },
  (g, W, H) => {
    frame(g, W, H, 58, 'Pantheon: a sphere in a room', true);
    const L = '#f1ecdf',
      cx = 360,
      cy = 336,
      r = 150;
    g.fillStyle = '#5b574c';
    g.beginPath();
    g.moveTo(cx - r - 40, cy + r);
    g.lineTo(cx - r - 40, cy - 40);
    g.arc(cx, cy, r + 26, Math.PI * 1.04, Math.PI * 1.45);
    g.arc(cx, cy, r, Math.PI * 1.45, Math.PI, true);
    g.lineTo(cx - r, cy + r);
    g.fill();
    g.beginPath();
    g.moveTo(cx + r + 40, cy + r);
    g.lineTo(cx + r + 40, cy - 40);
    g.arc(cx, cy, r + 26, -Math.PI * 0.04, -Math.PI * 0.45, true);
    g.arc(cx, cy, r, -Math.PI * 0.45, 0);
    g.lineTo(cx + r, cy + r);
    g.fill();
    g.setLineDash([9, 8]);
    g.strokeStyle = '#e9a13b';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(cx, cy, r, 0, 7);
    g.stroke();
    g.setLineDash([]);
    ln(
      g,
      [
        [cx - 20, cy - r - 30],
        [cx + 70, cy + r],
        [cx + 116, cy + r],
        [cx + 20, cy - r - 30],
      ],
      null,
      0,
      'rgba(255,240,200,.22)',
    );
    ln(
      g,
      [
        [cx - 240, cy + r],
        [cx + 240, cy + r],
      ],
      L,
      4,
    );
    txt(g, 'Oculus 8.8 m', 640, 220, 28, '#e9a13b', 700);
    txt(g, 'Height = width = 43.3 m', 640, 270, 28, L, 600);
    txt(g, 'Concrete, no steel,', 640, 330, 28, L, 600);
    txt(g, 'nearly 1900 years old.', 640, 364, 28, L, 600);
    txt(g, 'Yes, the rain comes in.', 640, 420, 24, '#b9b4a6', 500);
  },
  (g, W, H) => {
    frame(g, W, H, 76, 'Free plan');
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 4; j++) {
        g.fillStyle = INK;
        g.beginPath();
        g.arc(120 + i * 108, 170 + j * 96, 8, 0, 7);
        g.fill();
      }
    ln(
      g,
      [
        [92, 142],
        [580, 142],
        [580, 486],
        [92, 486],
        [92, 142],
      ],
      INK,
      3,
    );
    ln(
      g,
      [
        [180, 142],
        [180, 250],
        [300, 250],
      ],
      HOT,
      8,
    );
    ln(
      g,
      [
        [390, 486],
        [390, 330],
      ],
      HOT,
      8,
    );
    g.strokeStyle = HOT;
    g.lineWidth = 8;
    g.beginPath();
    g.arc(470, 250, 52, 0.4, 4.6);
    g.stroke();
    ln(
      g,
      [
        [210, 390],
        [330, 390],
      ],
      HOT,
      8,
    );
    ['Columns carry.', 'Walls only divide.', 'So the wall can bend,', 'slide, or go away.'].forEach((s, i) =>
      txt(g, s, 640, 210 + i * 46, 30, i < 2 ? INK : HOT, 700),
    );
  },
  (g, W, H) => {
    frame(g, W, H, 91, 'One long line', true);
    ln(
      g,
      [
        [70, 320],
        [960, 320],
      ],
      '#f1ecdf',
      5,
    );
    [
      ['2600 BC', 'pyramid'],
      ['447 BC', 'temple'],
      ['126', 'dome'],
      ['1163', 'vault'],
      ['1851', 'iron, glass'],
      ['1929', 'pavilion'],
      ['1960s', 'slab block'],
    ].forEach(([a, b], i) => {
      const x = 100 + i * 134,
        up = i % 2;
      g.fillStyle = HOT;
      g.beginPath();
      g.arc(x, 320, 11, 0, 7);
      g.fill();
      txt(g, a, x, up ? 286 : 368, 23, '#f1ecdf', 800, 'center');
      txt(g, b, x, up ? 256 : 398, 20, '#b9b4a6', 500, 'center');
      const y = up ? 224 : 480,
        L = '#e9a13b';
      [
        () =>
          ln(
            g,
            [
              [x - 38, y],
              [x, y - 46],
              [x + 38, y],
              [x - 38, y],
            ],
            L,
            3,
          ),
        () => {
          ln(
            g,
            [
              [x - 38, y - 34],
              [x, y - 54],
              [x + 38, y - 34],
              [x - 38, y - 34],
            ],
            L,
            3,
          );
          for (let k = -3; k < 4; k++)
            ln(
              g,
              [
                [x + k * 11, y - 34],
                [x + k * 11, y],
              ],
              L,
              3,
            );
        },
        () => {
          g.strokeStyle = L;
          g.lineWidth = 3;
          g.beginPath();
          g.arc(x, y - 6, 36, Math.PI, 0);
          g.closePath();
          g.stroke();
        },
        () =>
          ln(
            g,
            [
              [x - 26, y],
              [x - 26, y - 26],
              [x, y - 58],
              [x + 26, y - 26],
              [x + 26, y],
            ],
            L,
            3,
          ),
        () => {
          for (let k = -3; k < 4; k++)
            ln(
              g,
              [
                [x + k * 12, y],
                [x + k * 12, y - 34],
                [x, y - 52],
              ],
              L,
              2,
            );
        },
        () => {
          ln(
            g,
            [
              [x - 46, y - 32],
              [x + 46, y - 32],
            ],
            L,
            6,
          );
          ln(
            g,
            [
              [x - 40, y],
              [x + 40, y],
            ],
            L,
            4,
          );
          ln(
            g,
            [
              [x - 20, y],
              [x - 20, y - 32],
            ],
            L,
            3,
          );
        },
        () => {
          for (let k = 0; k < 5; k++)
            ln(
              g,
              [
                [x - 42, y - k * 11],
                [x + 42, y - k * 11],
              ],
              L,
              4,
            );
        },
      ][i]();
    });
  },
  (g, W, H) => {
    frame(g, W, H, 139, 'Last slide');
    txt(g, 'For next week, read:', 56, 180, 30, INK, 700);
    ['1. Chapter 4 (all of it)', '2. Chapter 5 (the pictures count)', '3. Visit one real building. Touch a wall.'].forEach((s, i) =>
      txt(g, s, 84, 240 + i * 50, 28, INK, 500),
    );
    txt(g, 'There are three more last slides.', 56, 450, 24, HOT, 600);
  },
];
export const IDLE = (g, W, H, a = 'LT1', b = 'No class now. Please switch off the lights.') => {
  g.fillStyle = '#17313a';
  g.fillRect(0, 0, W, H);
  txt(g, a, W / 2, 290, 120, '#dfeae6', 800, 'center');
  txt(g, b, W / 2, 350, 26, '#8fb0b0', 500, 'center');
};
export const COHORT_SLIDES = [
  (g, W, H) => {
    g.fillStyle = '#fbfbf8';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#1f4f7a';
    g.fillRect(0, 0, W, 96);
    txt(g, 'Cohort problem 7: eigenvalues', 48, 64, 42, '#fff', 800);
    txt(g, 'A room bounces at two speeds. Find both.', 60, 170, 32, '#222', 600);
    txt(g, 'A = [ 4  1 ; 2  3 ]', 60, 250, 46, '#1f4f7a', 700);
    ['a)  Write det(A - xI) = 0', 'b)  Solve for x', 'c)  Sketch the two directions'].forEach((s, i) =>
      txt(g, s, 60, 330 + i * 52, 31, '#333', 500),
    );
    txt(g, 'Groups of 5. 25 minutes.', 60, 530, 24, '#b8432c', 700);
    g.strokeStyle = '#1f4f7a';
    g.lineWidth = 5;
    g.beginPath();
    for (let i = 0; i < 90; i++) g.lineTo(610 + i * 4, 320 + Math.sin(i * 0.2) * 74 * Math.exp(-i * 0.02));
    g.stroke();
    g.strokeStyle = '#d98032';
    g.beginPath();
    for (let i = 0; i < 90; i++) g.lineTo(610 + i * 4, 320 + Math.sin(i * 0.5) * 50 * Math.exp(-i * 0.03));
    g.stroke();
  },
  (g, W, H) => {
    g.fillStyle = '#fbfbf8';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#1f4f7a';
    g.fillRect(0, 0, W, 96);
    txt(g, 'Time left', 48, 64, 42, '#fff', 800);
    txt(g, '12:00', W / 2, 370, 220, '#1f4f7a', 800, 'center');
    txt(g, 'Nobody has asked for the answer yet. Impressive.', W / 2, 480, 28, '#666', 500, 'center');
  },
];
export const NOSIG = (g, W, H) => {
  g.fillStyle = '#1639b8';
  g.fillRect(0, 0, W, H);
  txt(g, 'No signal', W / 2, 300, 64, '#fff', 700, 'center');
  txt(g, 'HDMI 2', W / 2, 350, 28, '#cdd8ff', 500, 'center');
};

// ---------------------------------------------------------------- the picture atlas of signs, papers and screens
export function signs() {
  const A = new Atlas(1024),
    P = (g, W, H, c = '#fbfaf5') => {
      g.fillStyle = c;
      g.fillRect(0, 0, W, H);
    },
    bar = (g, W, H, t = 'STUDIO') => {
      g.fillStyle = '#222';
      g.fillRect(8, H - 22, W - 16, 1.5);
      txt(g, t, 9, H - 9, 9, '#222', 700);
      txt(g, '1:200', W - 9, H - 9, 9, '#222', 600, 'right');
    };
  const elev = (g, x, y, s, c = '#222', w = 1.4) => {
    ln(
      g,
      [
        [x, y],
        [x + 110 * s, y],
      ],
      c,
      w * 1.6,
    );
    for (let i = 0; i < 4; i++) {
      ln(
        g,
        [
          [x + 12 * s, y - i * 18 * s],
          [x + 12 * s, y - (i + 1) * 18 * s],
          [x + (96 - i * 8) * s, y - (i + 1) * 18 * s],
          [x + (96 - i * 8) * s, y - i * 18 * s],
        ],
        c,
        w,
      );
      for (let k = 0; k < 6; k++)
        ln(
          g,
          [
            [x + (20 + k * 11) * s, y - i * 18 * s - 3],
            [x + (20 + k * 11) * s, y - (i + 1) * 18 * s + 4],
          ],
          c,
          w * 0.6,
        );
    }
  };
  A.add('s0', 150, 212, (g, W, H) => {
    P(g, W, H);
    elev(g, 116, 34, 0.24, '#222', 0.7);
    bar(g, W, H);
    hand(g, 'A4 drawing. A1 paper.', 8, 160, 12, RD);
  });
  A.add('s1', 150, 212, (g, W, H) => {
    P(g, W, H, '#e23a93');
    elev(g, 20, 120, 1, '#b3246f');
    bar(g, W, H);
    hand(g, 'no cyan, no hope', 12, 170, 14, '#fff');
  });
  A.add('s2', 150, 212, (g, W, H) => {
    P(g, W, H);
    g.fillStyle = '#0c0c0c';
    g.fillRect(16, 26, 118, 118);
    hand(g, 'hatch scale 0.001', 10, 170, 14, RD);
    bar(g, W, H);
  });
  A.add('s3', 150, 212, (g, W, H) => {
    P(g, W, H);
    for (let i = 0; i < 10; i++)
      for (let k = 0; k < 13 - (i % 3); k++) {
        g.strokeStyle = '#444';
        g.lineWidth = 1;
        g.strokeRect(12 + k * 10, 60 + i * 9, 6, 7);
      }
    txt(g, '□□□□ □□□', 12, 42, 24, '#222', 800);
    hand(g, 'font missing', 34, 176, 15, RD);
    bar(g, W, H);
  });
  A.add('s4', 150, 212, (g, W, H) => {
    P(g, W, H);
    g.save();
    g.translate(W, H);
    g.rotate(Math.PI);
    elev(g, 20, 130, 1);
    txt(g, 'NORTH', 20, 170, 20, '#222', 800);
    bar(g, W, H);
    g.restore();
    hand(g, 'gravity optional', 16, 30, 14, RD);
  });
  A.add('s5', 150, 212, (g, W, H) => {
    P(g, W, H);
    g.save();
    g.scale(1, 2.7);
    elev(g, 16, 66, 1);
    g.restore();
    hand(g, '"scaled to fit"', 24, 190, 15, RD);
  });
  A.add('s6', 76, 212, (g, W, H) => {
    P(g, W, H);
    elev(g, 14, 120, 1);
    txt(g, 'FINAL_final', 8, 30, 18, '#222', 800);
  });
  A.add('exit', 118, 48, (g, W, H) => {
    P(g, W, H, '#128a4a');
    txt(g, 'EXIT', W / 2, 38, 38, '#f4fff6', 800, 'center');
  });
  A.add('s7', 150, 212, (g, W, H) => {
    P(g, W, H);
    for (let i = 0; i < 60; i++) {
      g.fillStyle = ['#25a8d8', '#e23a93', '#f0c927', '#222'][i % 4];
      g.globalAlpha = 0.75;
      g.fillRect(0, 20 + i * 2.6, W, i % 7 === 0 ? 2 : 1);
    }
    g.globalAlpha = 1;
    elev(g, 20, 120, 1);
    hand(g, 'printhead said no', 12, 194, 14, RD);
  });
  A.add('panel', 300, 424, (g, W, H) => {
    P(g, W, H);
    txt(g, 'BETWEEN', 18, 46, 34, '#222', 800);
    txt(g, 'TWO COURTS', 18, 76, 26, '#c4532d', 800);
    g.fillStyle = '#d6e0dc';
    g.fillRect(18, 92, 264, 136);
    ln(
      g,
      [
        [18, 206],
        [282, 206],
        [282, 228],
        [18, 228],
      ],
      null,
      0,
      '#93a68a',
    );
    elev(g, 60, 206, 1.7, '#22302c', 1.6);
    for (let i = 0; i < 7; i++) {
      g.fillStyle = '#6f8f68';
      g.beginPath();
      g.arc(34 + ((i * 97) % 250), 196 - (i % 3) * 5, 11, 0, 7);
      g.fill();
    }
    for (let k = 0; k < 3; k++) {
      g.strokeStyle = '#222';
      g.lineWidth = 2;
      g.strokeRect(18 + k * 90, 246, 82, 82);
      ln(
        g,
        [
          [18 + k * 90 + 26, 246],
          [18 + k * 90 + 26, 290],
          [18 + k * 90 + 60, 290],
        ],
        '#222',
        2,
      );
      g.strokeRect(18 + k * 90 + 44, 300, 24, 16);
    }
    for (let i = 0; i < 7; i++) {
      g.fillStyle = '#aaa';
      g.fillRect(18, 344 + i * 7, 120 - (i % 3) * 20, 2.4);
      g.fillRect(154, 344 + i * 7, 124 - (i % 4) * 13, 2.4);
    }
    bar(g, W, H);
  });
  A.add('queue', 150, 212, (g, W, H) => {
    P(g, W, H, '#fffdf2');
    txt(g, 'PLOT QUEUE', 12, 28, 19, '#222', 800);
    for (let i = 0; i < 10; i++) {
      g.fillStyle = '#c5d2dc';
      g.fillRect(8, 46 + i * 16, W - 16, 1);
    }
    ['Lucius', 'Lucius', 'Lucius', 'Yu Fei', 'Lucius', 'Lucius (test)', 'Lucius (real)', 'Leme?', 'Lucius'].forEach((s, i) =>
      hand(g, `${i + 1}. ${s}`, 12, 44 + i * 16, 12, s[0] === 'L' && s[1] === 'u' ? BL : s[0] === 'L' ? GR : BK),
    );
  });
  A.add('cyan', 124, 118, (g, W, H) => {
    P(g, W, H, '#ffe95e');
    hand(g, 'OUT OF', 14, 34, 24, BK, 700);
    hand(g, 'CYAN', 20, 66, 31, '#1587b8', 700);
    hand(g, 'sky = grey, sorry', 6, 88, 12, BK);
    hand(g, '- 3rd floor ppl', 10, 106, 12, RD);
  });
  A.add('rules', 124, 90, (g, W, H) => {
    P(g, W, H);
    txt(g, 'BLADE IS SHARP', W / 2, 24, 14, '#b8322c', 800, 'center');
    txt(g, 'One person cuts.', W / 2, 46, 11, '#222', 600, 'center');
    txt(g, 'Everyone else', W / 2, 62, 11, '#222', 600, 'center');
    txt(g, 'keeps quiet.', W / 2, 77, 11, '#222', 600, 'center');
  });
  A.add('ac', 90, 64, (g, W, H) => AC(g, W, H, 19));
  A.add('sock', 30, 30, (g, W, H) => {
    P(g, W, H, '#fff');
    g.fillStyle = '#333';
    g.fillRect(12, 5, 6, 8);
    g.fillRect(5, 17, 8, 5);
    g.fillRect(17, 17, 8, 5);
  });
  A.add('cad', 200, 116, (g, W, H) => {
    P(g, W, H, '#212830');
    g.fillStyle = '#39434d';
    g.fillRect(0, 0, W, 10);
    g.fillRect(0, 10, 12, H);
    g.save();
    g.translate(28, 18);
    for (const [c, x0, y0, x1, y1] of [
      ['#e8e8e8', 0, 0, 140, 0],
      ['#e8e8e8', 140, 0, 140, 84],
      ['#e8e8e8', 140, 84, 0, 84],
      ['#e8e8e8', 0, 84, 0, 0],
      ['#f2d13c', 44, 0, 44, 50],
      ['#f2d13c', 44, 50, 90, 50],
      ['#46d07a', 100, 84, 100, 34],
      ['#e0554e', 20, 60, 70, 60],
      ['#46a8e0', 100, 34, 140, 34],
    ])
      ln(
        g,
        [
          [x0, y0],
          [x1, y1],
        ],
        c,
        1.6,
      );
    g.restore();
  });
  A.add('rhino', 200, 116, (g, W, H) => {
    P(g, W, H, '#a9b0b4');
    g.fillStyle = '#d8dcde';
    g.fillRect(0, 0, W, 9);
    for (let i = 0; i < 9; i++) {
      ln(
        g,
        [
          [0, 60 + i * 8],
          [W, 40 + i * 12],
        ],
        '#959da2',
        0.8,
      );
      ln(
        g,
        [
          [i * 26, H],
          [60 + i * 14, 40],
        ],
        '#959da2',
        0.8,
      );
    }
    ln(
      g,
      [
        [60, 80],
        [110, 92],
        [110, 42],
        [60, 34],
      ],
      '#333',
      1.2,
      '#e9e4d8',
    );
    ln(
      g,
      [
        [110, 92],
        [156, 74],
        [156, 32],
        [110, 42],
      ],
      '#333',
      1.2,
      '#bdb7a8',
    );
    ln(
      g,
      [
        [60, 34],
        [110, 42],
        [156, 32],
        [104, 25],
      ],
      '#333',
      1.2,
      '#f6f2e8',
    );
  });
  A.add('code', 200, 116, (g, W, H) => {
    P(g, W, H, '#191c22');
    for (let i = 0; i < 13; i++) {
      let x = 12 + ((i * 3) % 4) * 8;
      for (let k = 0; k < 4; k++) {
        const w = 10 + ((i * 7 + k * 13) % 30);
        g.fillStyle = ['#e08a5a', '#8cc3e8', '#a9d18e', '#c9c9d4'][(i + k) % 4];
        g.fillRect(x, 8 + i * 8, w, 3.4);
        x += w + 6;
      }
    }
  });
  A.add('slides', 200, 116, (g, W, H) => {
    P(g, W, H, '#fff');
    g.fillStyle = '#c4532d';
    g.fillRect(0, 0, 60, H);
    txt(g, 'Slide 1', 74, 44, 22, '#222', 800);
    g.fillStyle = '#bbb';
    for (let i = 0; i < 4; i++) g.fillRect(74, 60 + i * 11, 100 - i * 14, 4);
  });
  A.add('clock', 128, 128, (g, W) => {
    P(g, W, W, '#efefec');
    g.translate(64, 64);
    g.fillStyle = '#fff';
    g.beginPath();
    g.arc(0, 0, 62, 0, 7);
    g.fill();
    g.lineWidth = 5;
    g.strokeStyle = '#26292c';
    g.stroke();
    for (let i = 0; i < 60; i++) {
      g.save();
      g.rotate((i * Math.PI) / 30);
      g.fillStyle = '#26292c';
      i % 5 ? g.fillRect(-0.7, -56, 1.4, 5) : g.fillRect(-2, -56, 4, 13);
      g.restore();
    }
  });
  A.add('p0', 130, 184, (g, W, H) => {
    P(g, W, H, '#c5d92d');
    txt(g, 'CRIT', 10, 50, 42, '#1b2a1e', 800);
    txt(g, 'NIGHT', 10, 86, 38, '#1b2a1e', 800);
    txt(g, 'Bring one model', 10, 118, 14, '#1b2a1e', 700);
    txt(g, 'and one friend.', 10, 136, 14, '#1b2a1e', 700);
    txt(g, 'Thu, 7 pm, B2 L5', 10, 170, 13, '#1b2a1e', 800);
  });
  A.add('p1', 130, 184, (g, W, H) => {
    P(g, W, H, '#23303f');
    g.fillStyle = '#f0b04a';
    g.beginPath();
    g.arc(88, 62, 34, 0, 7);
    g.fill();
    ln(
      g,
      [
        [0, 110],
        [40, 74],
        [76, 112],
        [130, 60],
        [130, 130],
        [0, 130],
      ],
      null,
      0,
      '#4e7a78',
    );
    txt(g, 'Film club', 10, 152, 21, '#fff', 800);
    txt(g, 'Free popcorn, bad chairs', 10, 171, 10, '#c9d4dc', 600);
  });
  A.add('p2', 130, 184, (g, W, H) => {
    P(g, W, H, '#f3efe6');
    txt(g, 'LOST', 10, 42, 34, '#b8322c', 800);
    g.fillStyle = '#c9cdd0';
    g.fillRect(24, 74, 82, 13);
    for (let i = 0; i < 9; i++) {
      g.fillStyle = '#444';
      g.fillRect(28 + i * 9, 74, 1.5, i % 2 ? 5 : 8);
    }
    txt(g, 'Steel ruler, 30 cm.', 10, 116, 13, '#222', 700);
    txt(g, 'Has my name on it.', 10, 134, 13, '#222', 700);
    txt(g, 'I know it was you.', 10, 158, 13, '#b8322c', 700);
  });
  A.add('p3', 184, 130, (g, W, H) => {
    P(g, W, H, '#fff');
    g.fillStyle = '#1c7a86';
    g.fillRect(0, 0, W, 34);
    txt(g, 'Room booking: LT1', 10, 24, 17, '#fff', 800);
    [
      'Mon  9 to 6   History and Theory',
      'Tue  9 to 6   Physics 1',
      'Wed  9 to 1   (free afternoon)',
      'Thu  9 to 6   History and Theory',
      'Fri   9 to 1   (free afternoon)',
    ].forEach((s, i) => txt(g, s, 10, 54 + i * 16, 10.5, '#333', 600));
  });
  A.add('door', 128, 60, (g, W, H) => {
    P(g, W, H, '#24282b');
    txt(g, 'PRINT ROOM', 10, 28, 17, '#fff', 800);
    txt(g, '1.510', 10, 48, 14, '#c5d92d', 700);
  });
  A.add('door2', 128, 60, (g, W, H) => {
    P(g, W, H, '#24282b');
    txt(g, 'PI LAB', 10, 28, 20, '#fff', 800);
    txt(g, 'Open 24 hours', 10, 48, 13, '#c5d92d', 700);
  });
  A.add('door3', 128, 60, (g, W, H) => {
    P(g, W, H, '#24282b');
    txt(g, 'COHORT 5', 10, 28, 19, '#fff', 800);
    txt(g, '1.312', 10, 48, 14, '#c5d92d', 700);
  });
  return A;
}
export const AC = (g, W, H, t) => {
  g.fillStyle = '#eceeed';
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#b9cbb2';
  g.fillRect(8, 8, 74, 32);
  txt(g, t + '°C', 45, 34, 26, '#1f2b20', 800, 'center');
  g.fillStyle = '#9aa19e';
  for (let i = 0; i < 4; i++) g.fillRect(9 + i * 19, 47, 14, 9);
};
